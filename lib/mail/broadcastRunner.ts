// Emails of a broadcast (Admin → Releases) are sent on the server, not by the admin's open page:
// each step sends a batch (lib/products/releases.ts sendStep), then starts the next step as a request of its
// own, until the broadcast is done or paused. So it carries on when the browser is closed. The
// page only watches the counts; opening it (or the nightly job) restarts a run that stopped.
import crypto from "crypto";
import { resumeLimitPausedBroadcasts, stalledBroadcasts } from "@/lib/products/releases";
import { resumeLimitPausedMails, stalledMails } from "@/lib/mail/customMail";
import { mailAccounts, mailReserve, mailUsageToday } from "@/lib/mail/accounts";

const key = () => process.env.AUTH_SECRET || process.env.DATABASE_URL || "excel-to-kml";

/** The step address takes this token: only the site itself starts steps */
export const stepToken = (id: string) => crypto.createHmac("sha256", key()).update(`broadcast-step:${id}`).digest("hex");

export function validStepToken(id: string, token: string): boolean {
  const want = Buffer.from(stepToken(id));
  const got = Buffer.from(token);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}

/** Start the next step; it answers at once and sends after its answer (app/api/broadcasts/[id]/step) */
export async function kickBroadcast(origin: string, id: string): Promise<void> {
  try {
    const res = await fetch(`${origin}/api/broadcasts/${encodeURIComponent(id)}/step`, {
      method: "POST",
      headers: { authorization: `Bearer ${stepToken(id)}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) console.error("[broadcast] next step refused", id, res.status);
  } catch (err) {
    // the page or the nightly job starts it again
    console.error("[broadcast] couldn't start the next step", id, err);
  }
}

/** Admin → Email (lib/mail/customMail.ts): the same steps, at /api/mail/<id>/step, with a token of their own */
export async function kickMail(origin: string, id: string): Promise<void> {
  try {
    const res = await fetch(`${origin}/api/mail/${encodeURIComponent(id)}/step`, {
      method: "POST",
      headers: { authorization: `Bearer ${stepToken(`mail:${id}`)}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) console.error("[mail] next step refused", id, res.status);
  } catch (err) {
    console.error("[mail] couldn't start the next step", id, err);
  }
}

/** Restart every broadcast and admin email whose run stopped (a step that died, a deploy in between) */
export async function kickStalled(origin: string): Promise<number> {
  // a new UTC day: what paused at the daily limit carries on, if an account has room again
  if (await bulkRoomToday()) {
    await resumeLimitPausedMails().catch((e) => console.error("[mail] resume after the limit", e));
    await resumeLimitPausedBroadcasts().catch((e) => console.error("[broadcast] resume after the limit", e));
  }
  const ids = await stalledBroadcasts().catch(() => [] as string[]);
  const mails = await stalledMails().catch(() => [] as string[]);
  await Promise.all([...ids.map((id) => kickBroadcast(origin, id)), ...mails.map((id) => kickMail(origin, id))]);
  return ids.length + mails.length;
}

/** Some account may still send emails to many people today */
async function bulkRoomToday(): Promise<boolean> {
  if (!mailAccounts().length) return false;
  const { accounts } = await mailUsageToday();
  const reserve = mailReserve();
  return accounts.some((a) => !a.limited && (a.limit == null || a.sent < a.limit - reserve));
}
