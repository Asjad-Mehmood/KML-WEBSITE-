// Every email goes out through one of up to six sending accounts (SMTP), with a count per day.
//
//   Account A: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, SMTP_DAILY_LIMIT
//   Account B: SMTP2_HOST, SMTP2_PORT, SMTP2_USER, SMTP2_PASS, SMTP2_FROM, SMTP2_DAILY_LIMIT (optional)
//   Accounts C, D, E, F: SMTP3_..., SMTP4_..., SMTP5_..., SMTP6_... (optional), the same names
//   They are used in that order; a missing number is skipped (B, then D works).
//   MAIL_RESERVE  emails per account kept for sign-in codes, password resets and confirmations
//                 (default 30): emails to many people stop that many short of the limit
//
// When an account reaches its daily limit (by our count, or because its server says so), the next
// one takes over by itself. When every account is full, emails to many people pause and carry on
// by themselves after midnight UTC (the nightly job, app/api/cron/cleanup); a sign-in code still
// goes out through any account that has room. The count is in the "mail_usage" table, one row per
// account and UTC day.
import nodemailer from "nodemailer";
import { prisma } from "@/lib/db/prisma";

export interface MailAccount {
  /** "A", "B" or "C" */
  key: string;
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  /** emails per UTC day; null = no limit known */
  limit: number | null;
}

const num = (v: string | undefined): number | null => {
  const n = Number((v || "").trim());
  return (v || "").trim() && Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
};

/** The most sending accounts: A (SMTP_...) to F (SMTP6_...) */
export const MAX_MAIL_ACCOUNTS = 6;
const ACCOUNT_VARS: [key: string, prefix: string, fromVar: string][] = Array.from({ length: MAX_MAIL_ACCOUNTS }, (_, i) =>
  i === 0 ? ["A", "SMTP", "MAIL_FROM"] : [String.fromCharCode(65 + i), `SMTP${i + 1}`, `SMTP${i + 1}_FROM`]
);

export function mailAccounts(): MailAccount[] {
  const out: MailAccount[] = [];
  for (const [key, p, fromVar] of ACCOUNT_VARS) {
    const host = (process.env[`${p}_HOST`] || "").trim();
    const user = (process.env[`${p}_USER`] || "").trim();
    const pass = process.env[`${p}_PASS`] || "";
    if (!host || !user || !pass) continue;
    out.push({
      key,
      host,
      port: Number(process.env[`${p}_PORT`] || 587),
      user,
      pass,
      from: (process.env[fromVar] || "").trim() || user,
      limit: num(process.env[`${p}_DAILY_LIMIT`]),
    });
  }
  return out;
}

export const mailReserve = () => num(process.env.MAIL_RESERVE) ?? 30;

/** The UTC day, as the counts are kept */
export const mailDay = (d = new Date()) => d.toISOString().slice(0, 10);

let ready: Promise<void> | null = null;
function ensureUsageTable(): Promise<void> {
  if (!ready) {
    ready = prisma
      .$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS "mail_usage" (
          "day" TEXT NOT NULL,
          "account" TEXT NOT NULL,
          "sent" INTEGER NOT NULL DEFAULT 0,
          "limitedAt" TIMESTAMP(3),
          "lastError" TEXT,
          CONSTRAINT "mail_usage_pkey" PRIMARY KEY ("day", "account"))`
      )
      .then(() => undefined)
      .catch((e) => {
        ready = null;
        throw e;
      });
  }
  return ready;
}

export interface AccountUsage {
  key: string;
  host: string;
  /** the address emails go out from */
  from: string;
  sent: number;
  limit: number | null;
  /** its server refused more today */
  limited: boolean;
  lastError: string | null;
}

/** Today's count for every account, for Admin → Email */
export async function mailUsageToday(): Promise<{ day: string; reserve: number; accounts: AccountUsage[] }> {
  const day = mailDay();
  const accounts = mailAccounts();
  const rows = await readUsage(day);
  return {
    day,
    reserve: mailReserve(),
    accounts: accounts.map((a) => ({
      key: a.key,
      host: a.host,
      from: a.from,
      sent: rows.get(a.key)?.sent ?? 0,
      limit: a.limit,
      limited: !!rows.get(a.key)?.limitedAt,
      lastError: rows.get(a.key)?.lastError ?? null,
    })),
  };
}

async function readUsage(day: string) {
  try {
    await ensureUsageTable();
    const rows = await prisma.$queryRawUnsafe<{ account: string; sent: number; limitedAt: Date | null; lastError: string | null }[]>(
      `SELECT "account", "sent", "limitedAt", "lastError" FROM "mail_usage" WHERE "day" = $1`,
      day
    );
    return new Map(rows.map((r) => [r.account, r]));
  } catch (e) {
    // no database: send without counting rather than not at all
    console.error("[mail] couldn't read the daily count", e);
    return new Map<string, { sent: number; limitedAt: Date | null; lastError: string | null }>();
  }
}

async function addSent(day: string, key: string) {
  try {
    await ensureUsageTable();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "mail_usage" ("day", "account", "sent") VALUES ($1, $2, 1)
       ON CONFLICT ("day", "account") DO UPDATE SET "sent" = "mail_usage"."sent" + 1`,
      day,
      key
    );
  } catch (e) {
    console.error("[mail] couldn't count an email", e);
  }
}

async function markLimited(day: string, key: string, error: string) {
  try {
    await ensureUsageTable();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "mail_usage" ("day", "account", "sent", "limitedAt", "lastError") VALUES ($1, $2, 0, now(), $3)
       ON CONFLICT ("day", "account") DO UPDATE SET "limitedAt" = now(), "lastError" = $3`,
      day,
      key,
      error.slice(0, 300)
    );
  } catch (e) {
    console.error("[mail] couldn't note the limit", e);
  }
}

type SmtpError = { responseCode?: number; code?: string; message?: string };

/** The server says this account may not send more for now (a daily or hourly limit) */
export function isLimitError(err: unknown): boolean {
  const e = err as SmtpError;
  if (e?.code === LIMIT_CODE) return true;
  const m = e?.message || "";
  return /quota|daily|sending limit|limit (exceeded|reached)|rate limit|too many (messages|emails|mails|connections)|sending (has been )?(paused|suspended)/i.test(m);
}

/** The account itself didn't work (can't connect, login refused): try the next one */
function isAccountDown(err: unknown): boolean {
  const e = err as SmtpError;
  if (e?.code && ["EAUTH", "ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ECONNRESET", "ECONNREFUSED"].includes(e.code)) return true;
  return !!e?.responseCode && [421, 454, 535].includes(e.responseCode);
}

export const LIMIT_CODE = "EMAILLIMIT";
/** The start of the message an email to many people pauses with when every account is full */
export const LIMIT_PAUSE = "Daily email limit reached";

export class MailLimitError extends Error {
  code = LIMIT_CODE;
  constructor(important: boolean) {
    super(
      important
        ? `${LIMIT_PAUSE} on every sending account. Try again after midnight UTC, or add another account (SMTP2_...).`
        : `${LIMIT_PAUSE} on every sending account: it carries on by itself after midnight UTC.`
    );
  }
}

export interface OutgoingMail {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
  headers?: Record<string, string>;
  list?: { unsubscribe?: string | { url: string; comment: string } };
}

/**
 * Sends through the first account with room today, and moves to the next one when an account is
 * full or down. "important" (codes, resets, a test copy) may use the whole limit; "bulk" (emails to
 * many people) leaves MAIL_RESERVE free on each account. close() when done.
 */
export async function openMailSender(kind: "important" | "bulk") {
  const accounts = mailAccounts();
  if (!accounts.length) throw new Error("Email is not configured (set SMTP_HOST, SMTP_USER, SMTP_PASS).");
  const day = mailDay();
  const usage = await readUsage(day);
  const reserve = kind === "bulk" ? mailReserve() : 0;
  const sent = new Map(accounts.map((a) => [a.key, usage.get(a.key)?.sent ?? 0]));
  // full for today (by its server, or by our count) / not working in this run
  const full = new Set(accounts.filter((a) => usage.get(a.key)?.limitedAt).map((a) => a.key));
  const down = new Set<string>();
  const transports = new Map<string, ReturnType<typeof nodemailer.createTransport>>();
  const replyTo = (process.env.MAIL_REPLY_TO || "").trim();

  const underLimit = (a: MailAccount) => a.limit == null || (sent.get(a.key) ?? 0) < Math.max(0, a.limit - reserve);
  const hasRoom = (a: MailAccount) => !full.has(a.key) && !down.has(a.key) && underLimit(a);
  const transportOf = (a: MailAccount) => {
    let t = transports.get(a.key);
    if (!t) {
      t = nodemailer.createTransport({
        host: a.host,
        port: a.port,
        secure: a.port === 465,
        auth: { user: a.user, pass: a.pass },
        ...(kind === "bulk" ? { pool: true, maxConnections: 1, maxMessages: 200 } : {}),
      });
      transports.set(a.key, t);
    }
    return t;
  };

  return {
    /** the account the next email would go out through, or null when all are full */
    current: () => accounts.find(hasRoom)?.key ?? null,
    async send(m: OutgoingMail): Promise<{ account: string }> {
      let lastDown: unknown = null;
      for (const a of accounts) {
        if (!hasRoom(a)) continue;
        try {
          await transportOf(a).sendMail({
            from: a.from,
            // replies from every account reach the main mailbox
            replyTo: m.replyTo || replyTo || (a.key === "A" ? undefined : accounts[0].from),
            to: m.to,
            subject: m.subject,
            text: m.text,
            html: m.html,
            headers: m.headers,
            list: m.list,
          });
          sent.set(a.key, (sent.get(a.key) ?? 0) + 1);
          await addSent(day, a.key);
          return { account: a.key };
        } catch (err) {
          if (isLimitError(err)) {
            full.add(a.key);
            await markLimited(day, a.key, (err as Error)?.message || "Limit reached");
            continue;
          }
          if (isAccountDown(err)) {
            // not for the whole day: only this run moves on to the next account
            down.add(a.key);
            lastDown = err;
            continue;
          }
          // the address or the message was refused: another account won't help
          throw err;
        }
      }
      // nothing is full, the accounts just didn't work: that error, not "limit reached"
      if (lastDown && !accounts.some((a) => full.has(a.key) || !underLimit(a))) throw lastDown;
      throw new MailLimitError(kind === "important");
    },
    close() {
      for (const t of transports.values()) t.close();
    },
  };
}
