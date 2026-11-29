// Admin → Releases, email runs and Reviews: the reads behind /admin/releases, /admin/releases/[id],
// /admin/releases/emails, /admin/broadcasts/[id], /admin/reviews and /admin/reviews/[id].
// Built on lib/products/releases.ts, lib/products/releaseTools.ts and lib/content/reviews.ts.
import { prisma } from "@/lib/db/prisma";
import { adminReviews, type AdminReview } from "@/lib/content/reviews";
import { RELEASE_APPS, appById, compareVersions, ensureReleaseTables, forEmailOf, normVersion } from "@/lib/products/releases";
import { recipientsPreview } from "@/lib/products/releaseTools";
import { versionsInUse } from "@/lib/products/versionsInUse";
import { REVIEW_APPS } from "@/components/admin/menus";

export const PAGE = 50;
const safe = async <T>(p: Promise<T>, fallback: T, what: string): Promise<T> => {
  try {
    return await p;
  } catch (e) {
    console.error(`[admin releases] ${what}:`, e);
    return fallback;
  }
};
const iso = (d: Date | null | undefined) => (d ? new Date(d).toISOString() : null);

// ---------------------------------------------------------------- releases

export interface ReleaseFilter {
  app?: string;
  q?: string;
  /** never | sending | paused | done: its last release email */
  emailed?: string;
  page?: number;
}

/** Every release, newest first (by version within an app), with its last release email */
export async function releaseList(f: ReleaseFilter = {}) {
  await ensureReleaseTables();
  const rows = await prisma.productRelease.findMany({
    where: { ...(f.app && appById(f.app) ? { app: f.app } : {}) },
    include: { broadcasts: { where: { kind: "release" }, orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: { releasedAt: "desc" },
  });
  const q = (f.q || "").trim().toLowerCase();
  const list = rows
    .map((r) => {
      const b = r.broadcasts[0];
      return {
        id: r.id,
        app: r.app,
        appName: appById(r.app)?.name ?? r.app,
        version: r.version,
        title: r.title,
        releasedAt: r.releasedAt.toISOString(),
        email: b ? { id: b.id, status: b.status, sent: b.sent, total: b.total, failed: b.failed, at: b.createdAt.toISOString() } : null,
      };
    })
    .filter((r) => !q || [r.title, r.version, r.appName].some((x) => x.toLowerCase().includes(q)));
  const never = list.filter((r) => !r.email).length;
  const shown = list
    .filter((r) => !f.emailed || (f.emailed === "never" ? !r.email : r.email?.status === f.emailed))
    .sort((a, b) => b.releasedAt.localeCompare(a.releasedAt) || (a.app === b.app ? compareVersions(b.version, a.version) : 0));
  const page = Math.max(1, f.page || 1);
  const [sending, paused] = await Promise.all([
    prisma.releaseBroadcast.count({ where: { status: "sending" } }),
    prisma.releaseBroadcast.count({ where: { status: "paused" } }),
  ]);
  return { total: shown.length, rows: shown.slice((page - 1) * PAGE, page * PAGE), page, sending, paused, never, all: list.length };
}

/** One release: what it says, its emails, who would get one, who has updated, and reviews of it */
export async function releaseDetail(id: string) {
  await ensureReleaseTables();
  const r = await prisma.productRelease.findUnique({ where: { id }, include: { broadcasts: { orderBy: { createdAt: "desc" } } } });
  if (!r) return null;
  const app = appById(r.app);
  const reviewApp = REVIEW_APPS.find((a) => a.release === r.app)?.id;
  const [forEmail, appUsers, everyone, behind, inUse, reviews, siblings] = await Promise.all([
    safe(forEmailOf(r), null, "for email"),
    safe(recipientsPreview(id, "app", true), { count: 0, sample: [] }, "app users"),
    safe(recipientsPreview(id, "all", true), { count: 0, sample: [] }, "everyone"),
    safe(recipientsPreview(id, "behind", true), { count: 0, sample: [] }, "behind"),
    safe(versionsInUse(r.app), null, "versions in use"),
    reviewApp ? safe(adminReviews({ product: reviewApp, q: normVersion(r.version) }), null, "reviews") : Promise.resolve(null),
    prisma.productRelease.findMany({ where: { app: r.app }, select: { id: true, version: true, releasedAt: true } }),
  ]);
  const ordered = siblings.sort((a, b) => compareVersions(a.version, b.version));
  const at = ordered.findIndex((s) => s.id === id);
  const updated = (inUse?.people ?? []).filter((p) => compareVersions(p.version, r.version) >= 0).length;
  return {
    release: {
      id: r.id,
      app: r.app,
      appName: app?.name ?? r.app,
      version: r.version,
      title: r.title,
      notes: r.notes,
      link: r.link,
      linkLabel: r.linkLabel,
      releasedAt: r.releasedAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    },
    preview: forEmail ? { title: forEmail.title, notes: forEmail.notes.split("\n").filter(Boolean), link: forEmail.link, linkLabel: forEmail.linkLabel } : null,
    broadcasts: r.broadcasts.map((b) => ({ id: b.id, kind: b.kind, audience: b.audience, status: b.status, subject: b.subject, total: b.total, sent: b.sent, failed: b.failed, lastError: b.lastError, createdBy: b.createdBy, createdAt: b.createdAt.toISOString() })),
    audience: { app: appUsers.count, all: everyone.count, behind: behind.count },
    adoption: { known: inUse?.people.length ?? 0, updated, latest: inUse?.latest ?? "" },
    reviews: (reviews?.reviews ?? []).filter((x) => normVersion(x.version) === normVersion(r.version)),
    prev: at > 0 ? ordered[at - 1] : null,
    next: at >= 0 && at < ordered.length - 1 ? ordered[at + 1] : null,
  };
}

// ---------------------------------------------------------------- email runs

export interface RunFilter {
  app?: string;
  /** release | review */
  kind?: string;
  /** sending | paused | done */
  status?: string;
  page?: number;
}

/** Every release email and review request, newest first */
export async function runList(f: RunFilter = {}) {
  await ensureReleaseTables();
  const where = {
    ...(f.kind === "release" || f.kind === "review" ? { kind: f.kind } : {}),
    ...(["sending", "paused", "done"].includes(f.status || "") ? { status: f.status } : {}),
    ...(f.app && appById(f.app) ? { release: { app: f.app } } : {}),
  };
  const page = Math.max(1, f.page || 1);
  const [rows, total] = await Promise.all([
    prisma.releaseBroadcast.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE, include: { release: { select: { app: true, version: true } } } }),
    prisma.releaseBroadcast.count({ where }),
  ]);
  return {
    total,
    page,
    rows: rows.map((b) => ({
      id: b.id,
      kind: b.kind,
      audience: b.audience,
      status: b.status,
      subject: b.subject,
      total: b.total,
      sent: b.sent,
      failed: b.failed,
      lastError: b.lastError,
      createdBy: b.createdBy,
      createdAt: b.createdAt.toISOString(),
      releaseId: b.releaseId,
      app: b.release.app,
      appName: appById(b.release.app)?.name ?? b.release.app,
      version: b.release.version,
    })),
  };
}

export interface RecipientFilter {
  /** pending | sending | sent | failed */
  status?: string;
  q?: string;
  page?: number;
}

/** One email run: its counts and its recipients (each linked to their account when there is one) */
export async function runDetail(id: string, f: RecipientFilter = {}) {
  await ensureReleaseTables();
  const b = await prisma.releaseBroadcast.findUnique({ where: { id }, include: { release: true } });
  if (!b) return null;
  const where = {
    broadcastId: id,
    ...(["pending", "sending", "sent", "failed"].includes(f.status || "") ? { status: f.status } : {}),
    ...(f.q ? { OR: [{ email: { contains: f.q, mode: "insensitive" as const } }, { name: { contains: f.q, mode: "insensitive" as const } }] } : {}),
  };
  const page = Math.max(1, f.page || 1);
  const [rows, total, byStatus] = await Promise.all([
    prisma.releaseRecipient.findMany({ where, orderBy: [{ sentAt: { sort: "desc", nulls: "last" } }, { email: "asc" }], skip: (page - 1) * PAGE, take: PAGE }),
    prisma.releaseRecipient.count({ where }),
    prisma.releaseRecipient.groupBy({ by: ["status"], where: { broadcastId: id }, _count: true }),
  ]);
  const users = rows.length ? await prisma.user.findMany({ where: { email: { in: rows.map((r) => r.email), mode: "insensitive" } }, select: { id: true, email: true } }) : [];
  const userOf = new Map(users.map((u) => [u.email.toLowerCase(), u.id]));
  const counts = Object.fromEntries(byStatus.map((s) => [s.status, s._count])) as Record<string, number>;
  return {
    run: {
      id: b.id,
      kind: b.kind,
      audience: b.audience,
      status: b.status,
      subject: b.subject,
      total: b.total,
      sent: b.sent,
      failed: b.failed,
      lastError: b.lastError,
      createdBy: b.createdBy,
      createdAt: b.createdAt.toISOString(),
      finishedAt: iso(b.finishedAt),
    },
    release: { id: b.release.id, app: b.release.app, appName: appById(b.release.app)?.name ?? b.release.app, version: b.release.version, title: b.release.title },
    counts: { pending: (counts.pending ?? 0) + (counts.sending ?? 0), sent: counts.sent ?? 0, failed: counts.failed ?? 0 },
    total,
    page,
    rows: rows.map((r) => ({ id: r.id, email: r.email, name: r.name, status: r.status, error: r.error, sentAt: iso(r.sentAt), userId: userOf.get(r.email.toLowerCase()) ?? null })),
  };
}

// ---------------------------------------------------------------- reviews

export interface ReviewQuery {
  app?: string;
  status?: string;
  stars?: number;
  q?: string;
  sort?: string;
  withComment?: boolean;
  page?: number;
}

/** Reviews, filtered and paged, with each program's numbers */
export async function reviewList(f: ReviewQuery = {}) {
  const r = await adminReviews({ product: f.app, status: f.status, stars: f.stars, q: f.q, sort: f.sort, withComment: f.withComment });
  const page = Math.max(1, f.page || 1);
  const programs = REVIEW_APPS.map((a) => {
    const rows = r.summary.filter((s) => s.product === a.id);
    const count = rows.reduce((n, s) => n + s.count, 0);
    const avg = count ? rows.reduce((n, s) => n + s.average * s.count, 0) / count : 0;
    return { id: a.id, name: a.name, count, pending: rows.find((s) => s.status === "pending")?.count ?? 0, average: Math.round(avg * 10) / 10 };
  });
  return { total: r.reviews.length, rows: r.reviews.slice((page - 1) * PAGE, page * PAGE), page, programs };
}

/** One review, with the person's other reviews */
export async function reviewDetail(id: string) {
  const one = await prisma.$queryRawUnsafe<{ userId: string }[]>(`SELECT "userId" FROM "reviews" WHERE "id" = $1`, id).catch(() => []);
  if (!one[0]) return null;
  const all = await adminReviews({});
  const review = all.reviews.find((x) => x.id === id) as (AdminReview & { needsALook: boolean }) | undefined;
  if (!review) return null;
  return { review, others: all.reviews.filter((x) => x.userId === review.userId && x.id !== id) };
}

export const RELEASE_APP_LIST = RELEASE_APPS.map((a) => ({ id: a.id, name: a.name }));
