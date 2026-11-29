import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import nodemailer from "nodemailer";

// No database here: the daily count starts at 0 and is kept in the sender for its run.
delete process.env.DATABASE_URL;

type Sent = { account: string; to: string; from: string; replyTo?: string };
let sent: Sent[] = [];
// what each account's server answers: "ok", "limit" (its daily limit) or "down" (can't connect)
let answer: Record<string, "ok" | "limit" | "down"> = {};
const real = nodemailer.createTransport;
(nodemailer as unknown as { createTransport: unknown }).createTransport = (opts: { host: string }) => ({
  sendMail: async (m: { to: string; from: string; replyTo?: string }) => {
    const a = answer[opts.host] ?? "ok";
    if (a === "limit") throw Object.assign(new Error("550 5.4.5 Daily user sending limit exceeded"), { responseCode: 550 });
    if (a === "down") throw Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" });
    sent.push({ account: opts.host, to: m.to, from: m.from, replyTo: m.replyTo });
  },
  close() {},
});
void real;

const { mailAccounts, openMailSender, isLimitError, MailLimitError } = await import("@/lib/mail/accounts");

function setAccounts(limitA: string, withB = true) {
  for (const k of Object.keys(process.env)) if (/^SMTP\d?_|^MAIL_/.test(k)) delete process.env[k];
  Object.assign(process.env, { SMTP_HOST: "a.example", SMTP_USER: "a@x.com", SMTP_PASS: "p", MAIL_FROM: "SurveyX <a@x.com>", SMTP_DAILY_LIMIT: limitA, MAIL_RESERVE: "2" });
  if (withB) Object.assign(process.env, { SMTP2_HOST: "b.example", SMTP2_USER: "b@x.com", SMTP2_PASS: "p", SMTP2_DAILY_LIMIT: "5" });
}
const mail = (to: string) => ({ to, subject: "s", text: "t", html: "<p>t</p>" });

beforeEach(() => {
  sent = [];
  answer = {};
});

test("accounts come from the SMTP_, SMTP2_ and SMTP3_ variables", () => {
  setAccounts("4");
  const a = mailAccounts();
  assert.deepEqual(a.map((x) => [x.key, x.host, x.limit]), [["A", "a.example", 4], ["B", "b.example", 5]]);
  assert.equal(a[1].from, "b@x.com");
});

test("accounts 3 to 6 work too, in order, and a missing number is skipped", () => {
  setAccounts("4");
  Object.assign(process.env, { SMTP4_HOST: "d.example", SMTP4_USER: "d@x.com", SMTP4_PASS: "p", SMTP6_HOST: "f.example", SMTP6_USER: "f@x.com", SMTP6_PASS: "p", SMTP6_DAILY_LIMIT: "100" });
  assert.deepEqual(mailAccounts().map((x) => [x.key, x.host]), [["A", "a.example"], ["B", "b.example"], ["D", "d.example"], ["F", "f.example"]]);
});

test("emails to many people move to account B at A's limit, keeping the reserve", async () => {
  setAccounts("4");
  const s = await openMailSender("bulk");
  for (let i = 0; i < 5; i++) await s.send(mail(`u${i}@y.com`));
  // A: 4 - reserve 2 = 2, then B (5 - 2 = 3)
  assert.deepEqual(sent.map((x) => x.account), ["a.example", "a.example", "b.example", "b.example", "b.example"]);
  // replies to an email from B reach the main mailbox
  assert.equal(sent[2].replyTo, "SurveyX <a@x.com>");
  await assert.rejects(() => s.send(mail("late@y.com")), (e: Error) => e instanceof MailLimitError && /carries on by itself/.test(e.message));
  s.close();
});

test("a sign-in code may use the reserve", async () => {
  setAccounts("2", false);
  const s = await openMailSender("important");
  await s.send(mail("1@y.com"));
  await s.send(mail("2@y.com"));
  await assert.rejects(() => s.send(mail("3@y.com")), MailLimitError);
  assert.equal(sent.length, 2);
});

test("an account whose server says 'limit' is skipped, and B sends", async () => {
  setAccounts("");
  answer["a.example"] = "limit";
  const s = await openMailSender("bulk");
  const r = await s.send(mail("x@y.com"));
  assert.equal(r.account, "B");
  assert.equal(sent[0].account, "b.example");
});

test("an account that is down hands over to the next; with none left its own error comes back", async () => {
  setAccounts("");
  answer["a.example"] = "down";
  const s = await openMailSender("important");
  assert.equal((await s.send(mail("x@y.com"))).account, "B");
  answer["b.example"] = "down";
  const t = await openMailSender("important");
  await assert.rejects(() => t.send(mail("x@y.com")), /ECONNREFUSED/);
});

test("which errors mean a limit", () => {
  assert.ok(isLimitError({ message: "550 5.4.5 Daily user sending limit exceeded" }));
  assert.ok(isLimitError({ message: "421 Rate limit reached, try later" }));
  assert.ok(isLimitError({ message: "You have exceeded your quota" }));
  assert.ok(!isLimitError({ message: "552 Message size exceeds fixed maximum" }));
  assert.ok(!isLimitError({ message: "550 No such user here" }));
});
