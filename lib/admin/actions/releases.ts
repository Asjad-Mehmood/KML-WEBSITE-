"use server";

// Admin → Releases, email runs and Reviews: the changes (Server Actions). Each checks the admin
// session and its input, writes the admin log, then has the pages it touches load again. Emails are
// sent on the server in steps (lib/mail/broadcastRunner.ts), started here after the answer.
import { after } from "next/server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { logAdmin } from "@/lib/admin/adminLog";
import { adminForAction } from "@/lib/admin/session";
import { kickBroadcast } from "@/lib/mail/broadcastRunner";
import { isMailConfigured } from "@/lib/mail/mailer";
import { cancelBroadcast, checkRelease, deleteRelease, pauseBroadcast, resumeBroadcast, sendTest, startBroadcast, updateRelease, type Audience } from "@/lib/products/releases";
import { retryFailed } from "@/lib/products/releaseTools";
import { deleteReviews, setReviewsStatus, type ReviewStatus } from "@/lib/content/reviews";
import type { ActionResult } from "@/lib/admin/actions/people";

const fail = (e: unknown, fallback: string): ActionResult => ({ ok: false, error: e instanceof Error && e.message ? e.message : fallback });
async function ctx() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return { req: { headers: h as unknown as Headers }, origin: `${proto}://${host}` };
}
const touched = (releaseId?: string, runId?: string) => {
  revalidatePath("/admin/releases", "layout");
  if (releaseId) revalidatePath(`/admin/releases/${releaseId}`);
  if (runId) revalidatePath(`/admin/broadcasts/${runId}`);
};

export interface ReleaseForm {
  app: string;
  version: string;
  releasedAt: string;
  title: string;
  notes: string;
  link: string;
  linkLabel: string;
}

export async function saveRelease(id: string, form: ReleaseForm): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    const c = checkRelease(form);
    if (!c.ok) return { ok: false, error: c.error };
    await updateRelease(id, c.data);
    await logAdmin(admin, "release.save", `${c.data.app} ${c.data.version}`, c.data.title, (await ctx()).req);
    touched(id);
    return { ok: true, id };
  } catch (e) {
    return fail(e, "Couldn't save the release.");
  }
}

export async function removeRelease(id: string, label: string): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    await deleteRelease(id);
    await logAdmin(admin, "release.delete", label.slice(0, 120), "", (await ctx()).req);
    touched();
    return { ok: true };
  } catch (e) {
    return fail(e, "Couldn't delete the release.");
  }
}

/** A copy of the release email to the admin's own address */
export async function testRelease(id: string): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    if (!isMailConfigured()) return { ok: false, error: "Email isn't set up (SMTP_HOST, SMTP_USER, SMTP_PASS)." };
    await sendTest(id, { name: admin.name, email: admin.email });
    return { ok: true };
  } catch (e) {
    return fail(e, "Couldn't send the test.");
  }
}

/** Emails the release; the run's page shows it going out */
export async function emailRelease(id: string, audience: Audience, onlyNew: boolean): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    if (!isMailConfigured()) return { ok: false, error: "Email isn't set up (SMTP_HOST, SMTP_USER, SMTP_PASS)." };
    const who: Audience = audience === "all" ? "all" : audience === "behind" ? "behind" : "app";
    const runId = await startBroadcast(id, onlyNew, who, admin.email);
    const { req, origin } = await ctx();
    after(() => kickBroadcast(origin, runId));
    await logAdmin(admin, "release.send", `Release ${id}`, `To ${who === "all" ? "everyone" : who === "behind" ? "people on an older version" : "app users"}${onlyNew ? ", only people not emailed yet" : ""}`, req);
    touched(id, runId);
    return { ok: true, id: runId };
  } catch (e) {
    return fail(e, "Couldn't start the email.");
  }
}

/** Pause, carry on or stop an email run */
export async function controlRun(runId: string, action: "pause" | "resume" | "cancel"): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    const b = action === "pause" ? await pauseBroadcast(runId) : action === "resume" ? await resumeBroadcast(runId) : await cancelBroadcast(runId);
    const { req, origin } = await ctx();
    if (action === "resume") after(() => kickBroadcast(origin, runId));
    await logAdmin(admin, "release.send", `Email run ${runId}`, { pause: "Paused", resume: "Resumed", cancel: "Cancelled" }[action], req);
    touched(b.releaseId, runId);
    return { ok: true, id: runId };
  } catch (e) {
    return fail(e, "Couldn't change the email run.");
  }
}

/** A new run to only the people this one failed for */
export async function retryRun(runId: string): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    if (!isMailConfigured()) return { ok: false, error: "Email isn't set up (SMTP_HOST, SMTP_USER, SMTP_PASS)." };
    const id = await retryFailed(runId, admin.email);
    const { req, origin } = await ctx();
    after(() => kickBroadcast(origin, id));
    await logAdmin(admin, "release.retry", `Email ${runId}`, "Sent again to the people it failed for", req);
    touched(undefined, id);
    return { ok: true, id };
  } catch (e) {
    return fail(e, "Couldn't send it again.");
  }
}

/** Publish, hide, send back to waiting, or delete reviews (up to 200 at once) */
export async function moderateReviews(ids: string[], to: ReviewStatus | "delete"): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    const list = [...new Set(ids.filter((x) => typeof x === "string" && /^[\w-]{1,64}$/.test(x)))].slice(0, 200);
    if (!list.length) return { ok: false, error: "Which reviews?" };
    if (to !== "delete" && !["pending", "published", "hidden"].includes(to)) return { ok: false, error: "Publish, hide or waiting?" };
    const n = to === "delete" ? await deleteReviews(list) : await setReviewsStatus(list, to);
    await logAdmin(admin, "review.moderate", list.length === 1 ? `Review ${list[0]}` : `${n} reviews`, to === "delete" ? "Deleted" : `Set to ${to}`, (await ctx()).req);
    revalidatePath("/admin/reviews", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e, "Couldn't change the reviews.");
  }
}

/** Publishes the waiting reviews that look fine: 4 or 5 stars, a comment, nothing that needs a look (a link …) */
export async function publishGoodReviews(product?: string): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    const { adminReviews } = await import("@/lib/content/reviews");
    const { reviews } = await adminReviews({ status: "pending", product: product || undefined });
    const ids = reviews.filter((r) => r.rating >= 4 && r.comment.trim() && !r.needsALook).map((r) => r.id).slice(0, 200);
    if (!ids.length) return { ok: false, error: "No waiting review is clearly good: check them one by one." };
    const n = await setReviewsStatus(ids, "published");
    await logAdmin(admin, "review.moderate", `${n} reviews`, "Published the good ones", (await ctx()).req);
    revalidatePath("/admin/reviews", "layout");
    return { ok: true, id: String(n) };
  } catch (e) {
    return fail(e, "Couldn't publish them.");
  }
}
