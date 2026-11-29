// Admin → a person: the parts of their pages, and what several parts work out from the same data.
import { actionLabel } from "@/lib/admin/activityKinds";
import { APP_NAMES, type Person, type Tab } from "@/components/admin/person/parts";

/** The person's pages, in menu order: "" is the summary (/admin/people/[id]) */
export const PERSON_TABS = ["", "files", "points", "jobs", "activity", "downloads", "devices", "feedback", "account"] as const;
export type PersonTab = (typeof PERSON_TABS)[number];
export const isPersonTab = (t: string): t is PersonTab => (PERSON_TABS as readonly string[]).includes(t);

/** The window's old part names → the page address */
const OLD: Record<Tab, PersonTab> = { overview: "", files: "files", points: "points", work: "jobs", activity: "activity", downloads: "downloads", toolkit: "devices", feedback: "feedback", account: "account" };
export const tabPath = (t: Tab) => OLD[t];

export function derived(data: Person) {
  const files = data.files ?? [];
  const activities = data.activities ?? [];
  const downloads = data.downloads ?? [];
  const points = data.points?.conversions ?? [];
  const dl = new Map<string, number>();
  for (const d of downloads) dl.set(d.app ?? d.assetType, (dl.get(d.app ?? d.assetType) ?? 0) + 1);
  return {
    files,
    activities,
    downloads,
    points,
    pointsTotal: data.points?.total ?? points.length,
    counts: data.counts,
    jobsTotal: (data.jobs?.length ?? 0) + (data.slope?.length ?? 0) + (data.traverseJobs ?? 0),
    feedbackTotal: (data.reviews?.length ?? 0) + (data.messages?.length ?? 0),
    dlApps: [...dl].sort((a, b) => b[1] - a[1]),
    blocked: !!data.control?.blocked,
    emailState: data.emailStatus?.verifiedAt ? "confirmed" : data.emailStatus?.required ? "waiting" : "older",
    lastDownload: downloads[0]?.timestamp ?? null,
    lastActivity: activities[0]?.timestamp ?? data.stats?.lastActive ?? null,
  };
}

/** What they did lately, across everything, newest first */
export function timelineOf(data: Person) {
  type Ev = { at: string; kind: string; title: string; sub?: string; tone: string; go: Tab };
  const ev: Ev[] = [
    ...data.activities.slice(0, 40).map((a) => ({
      at: a.timestamp,
      kind: actionLabel(a.action),
      title: a.title,
      sub: [a.fileName, a.pointsCount ? `${a.pointsCount.toLocaleString()} points` : "", a.crs].filter(Boolean).join(" · "),
      tone: a.status === "error" ? "text-rose-300" : "text-slate-200",
      go: "activity" as Tab,
    })),
    ...data.downloads.slice(0, 20).map((d) => ({ at: d.timestamp, kind: "Download", title: `${APP_NAMES[d.app ?? ""] ?? d.assetType} ${d.version}`, sub: d.fileName, tone: "text-blue-300", go: "downloads" as Tab })),
    ...data.reviews.map((r) => ({ at: r.updatedAt ?? "", kind: "Review", title: `${r.rating}★ ${APP_NAMES[r.product] ?? r.product}`, sub: r.comment, tone: "text-amber-300", go: "feedback" as Tab })),
    ...data.messages.map((m) => ({ at: m.createdAt, kind: "Message", title: `Contact form: ${m.topic}`, sub: m.message, tone: "text-violet-300", go: "feedback" as Tab })),
    ...data.toolkit.events.slice(0, 10).map((e) => ({
      at: e.createdAt ?? "",
      kind: "Toolkit",
      title: `${e.action} ${APP_NAMES[e.tool] ?? e.tool}${e.toVersion ? ` ${e.toVersion}` : ""}`,
      sub: e.message,
      tone: e.action === "failed" ? "text-rose-300" : "text-emerald-300",
      go: "toolkit" as Tab,
    })),
  ];
  return ev.filter((e) => e.at).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 14);
}
