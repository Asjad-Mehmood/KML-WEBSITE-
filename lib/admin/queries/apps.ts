// Admin → Apps and PCs: the reads behind /admin/apps, /admin/apps/[app]/{people,pcs,versions} and
// /admin/pcs (app/admin/apps, app/admin/pcs). Built on the app overview (lib/products/appOverview.ts),
// who has which version (lib/products/versionsInUse.ts) and the Toolkit's PCs (lib/toolkit/store.ts).
import { cache } from "react";
import { prisma } from "@/lib/db/prisma";
import { APP_DEFS, appDef, appOverview, latestOf } from "@/lib/products/appOverview";
import { appById, compareVersions, normVersion } from "@/lib/products/releases";
import { versionsInUse } from "@/lib/products/versionsInUse";
import { deviceEvents, ensureToolkitTables, listDevices, type DeviceRow } from "@/lib/toolkit/store";

export const APP_IDS = APP_DEFS.map((a) => a.id);
export const isAppId = (id: string) => APP_IDS.includes(id);
export const PAGE = 50;

const safe = async <T>(p: Promise<T>, fallback: T, what: string): Promise<T> => {
  try {
    return await p;
  } catch (e) {
    console.error(`[admin apps] ${what}:`, e);
    return fallback;
  }
};

/** The newest version of a program (the site's, or GitHub's when newer), once per request */
export const newestVersion = cache(async (id: string) => {
  const offered = appById(id)?.current ?? "";
  return safe(latestOf(id, offered), offered, `latest ${id}`);
});

export type VersionState = "current" | "behind" | "unknown";
export const stateOf = (version: string | null | undefined, latest: string): VersionState => {
  const v = version ? normVersion(version) : "";
  if (!/^\d/.test(v) || !latest) return "unknown";
  return compareVersions(v, latest) < 0 ? "behind" : "current";
};

// ---------------------------------------------------------------- every program

export interface AppGlance {
  id: string;
  name: string;
  latest: string;
  github: string | null;
  downloads: { cur: number; prev: number };
  people: { cur: number; prev: number };
  errors: { cur: number; prev: number };
  /** PCs with it through the Survey Toolkit, and how many have an older version */
  pcs: number;
  pcsBehind: number;
  releases: number;
}

/** Each program's last 30 days against the 30 before, for /admin/apps */
export async function appsAtAGlance(days = 30): Promise<AppGlance[]> {
  const [all, toolkitPcs, toolkitBehind] = await Promise.all([
    Promise.all(APP_DEFS.map((a) => safe(appOverview(a.id, days), null, `overview ${a.id}`))),
    // the Toolkit itself is on every PC
    listPcs({ app: "toolkit" }),
    listPcs({ app: "toolkit", status: "behind" }),
  ]);
  return APP_DEFS.map((a, i) => {
    const o = all[i];
    const pcs = a.id === "toolkit" ? [{ count: toolkitPcs.total - toolkitBehind.total, status: "current" }, { count: toolkitBehind.total, status: "behind" }] : (o?.toolkit.pcs ?? []);
    return {
      id: a.id,
      name: a.name,
      latest: o?.app.latest ?? appById(a.id)?.current ?? "",
      github: o?.app.github ?? null,
      downloads: o?.totals.downloads ?? { cur: 0, prev: 0 },
      people: o?.totals.people ?? { cur: 0, prev: 0 },
      errors: o?.totals.errors ?? { cur: 0, prev: 0 },
      pcs: pcs.reduce((s, p) => s + p.count, 0),
      pcsBehind: pcs.filter((p) => p.status === "behind").reduce((s, p) => s + p.count, 0),
      releases: o?.releases.length ?? 0,
    };
  });
}

// ---------------------------------------------------------------- who uses a program

export interface AppPeopleFilter {
  q?: string;
  version?: string;
  /** behind | current */
  status?: string;
  /** app | toolkit | download: what told us the version */
  source?: string;
  page?: number;
}

/** Everyone we know has the program, with their version, the ones behind first; paged */
export async function appPeople(appId: string, f: AppPeopleFilter = {}) {
  const v = await safe(versionsInUse(appId), null, `versions ${appId}`);
  const all = v?.people ?? [];
  const q = (f.q || "").trim().toLowerCase();
  const rows = all.filter(
    (p) =>
      (!q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)) &&
      (!f.version || p.version === normVersion(f.version)) &&
      (!f.status || (f.status === "behind" ? p.behind : !p.behind)) &&
      (!f.source || p.source === f.source)
  );
  const page = Math.max(1, f.page || 1);
  return {
    latest: v?.latest ?? (await newestVersion(appId)),
    total: rows.length,
    all: all.length,
    behind: v?.behind ?? 0,
    current: v?.current ?? 0,
    versions: v?.versions ?? [],
    rows: rows.slice((page - 1) * PAGE, page * PAGE),
    page,
  };
}

// ---------------------------------------------------------------- PCs

export interface PcRow {
  id: string;
  name: string;
  windows: string;
  userId: string;
  email: string | null;
  userName: string | null;
  toolkitVersion: string;
  /** every program the Toolkit sees on it, with its version */
  tools: Record<string, string>;
  firstSeen: string;
  lastSeen: string;
}

const pcRow = (d: DeviceRow): PcRow => ({
  id: d.id,
  name: d.name,
  windows: d.windows,
  userId: d.userId,
  email: d.email,
  userName: d.userName,
  toolkitVersion: d.toolkitVersion,
  tools: Object.fromEntries(Object.entries(d.tools).map(([k, v]) => [k, typeof v === "string" ? v : String((v as { version?: string })?.version ?? "")])),
  firstSeen: new Date(d.firstSeen).toISOString(),
  lastSeen: new Date(d.lastSeen).toISOString(),
});

/** A program's version on a PC: the Toolkit's own, or the tool's ("" when it isn't there) */
export const versionOn = (pc: PcRow, appId: string) => (appId === "toolkit" ? pc.toolkitVersion : (pc.tools[appId] ?? ""));

export interface PcFilter {
  q?: string;
  /** only PCs with this program */
  app?: string;
  version?: string;
  /** behind | current: of the program in `app` */
  status?: string;
  /** seen within this many days; negative: not for that many */
  seen?: number;
  page?: number;
}

/** The Toolkit's PCs, newest seen first, filtered and paged */
export async function listPcs(f: PcFilter = {}) {
  const all = (await safe(listDevices(), [] as DeviceRow[], "devices")).map(pcRow);
  const latest = f.app ? await newestVersion(f.app) : "";
  const q = (f.q || "").trim().toLowerCase();
  const now = Date.now();
  const rows = all.filter((pc) => {
    if (q && ![pc.name, pc.windows, pc.email, pc.userName, pc.id].some((x) => x?.toLowerCase().includes(q))) return false;
    if (f.seen && f.seen > 0 && now - Date.parse(pc.lastSeen) > f.seen * 864e5) return false;
    if (f.seen && f.seen < 0 && now - Date.parse(pc.lastSeen) < -f.seen * 864e5) return false;
    if (!f.app) return true;
    const v = versionOn(pc, f.app);
    if (!v) return false;
    if (f.version && normVersion(v) !== normVersion(f.version)) return false;
    if (f.status && stateOf(v, latest) !== f.status) return false;
    return true;
  });
  const page = Math.max(1, f.page || 1);
  return { latest, total: rows.length, all: all.length, rows: rows.slice((page - 1) * PAGE, page * PAGE), page };
}

/** One PC: who, what is on it (each program against its newest version) and its whole history */
export async function pcDetail(id: string) {
  await ensureToolkitTables();
  const found = await prisma.$queryRawUnsafe<(Omit<DeviceRow, "tools"> & { tools: string })[]>(
    `SELECT d."id", d."userId", u."email", u."name" AS "userName", d."name", d."windows", d."toolkitVersion", d."tools", d."firstSeen", d."lastSeen"
       FROM "toolkit_devices" d LEFT JOIN "users" u ON u."id" = d."userId" WHERE d."id" = $1`,
    id
  );
  if (!found[0]) return null;
  let tools: Record<string, string> = {};
  try {
    const t = JSON.parse(found[0].tools) as unknown;
    if (t && typeof t === "object") tools = t as Record<string, string>;
  } catch {
    // no tools
  }
  const pc = pcRow({ ...found[0], tools });
  const ids = ["toolkit", ...Object.keys(pc.tools).filter((t) => pc.tools[t])];
  const [latest, events, others] = await Promise.all([
    Promise.all(ids.map((t) => (appDef(t) ? newestVersion(t) : Promise.resolve("")))),
    safe(deviceEvents(id), [], "pc events"),
    // the person's other PCs
    prisma.$queryRawUnsafe<{ id: string; name: string; lastSeen: Date }[]>(`SELECT "id","name","lastSeen" FROM "toolkit_devices" WHERE "userId" = $1 AND "id" <> $2 ORDER BY "lastSeen" DESC`, pc.userId, id).catch(() => []),
  ]);
  const programs = ids.map((t, i) => {
    const version = versionOn(pc, t);
    return { id: t, version, latest: latest[i], state: stateOf(version, latest[i]) };
  });
  return {
    pc,
    programs,
    events: events.map((e) => ({ id: e.id, tool: e.tool, action: e.action, fromVersion: e.fromVersion, toVersion: e.toVersion, message: e.message, at: new Date(e.createdAt).toISOString() })),
    others: others.map((o) => ({ id: o.id, name: o.name, lastSeen: new Date(o.lastSeen).toISOString() })),
  };
}

// ---------------------------------------------------------------- versions of a program

export interface VersionLine {
  version: string;
  state: VersionState;
  people: number;
  pcs: number;
  downloads: number;
  /** its release in Admin → Releases, when there is one */
  release: { title: string; releasedAt: string } | null;
}

/** Every version of a program we know of, newest first: who has it, on how many PCs, how often downloaded (a year) */
export async function appVersions(appId: string) {
  const [latest, overview, people, devices] = await Promise.all([
    newestVersion(appId),
    safe(appOverview(appId, 365), null, `overview ${appId}`),
    safe(versionsInUse(appId), null, `versions ${appId}`),
    safe(listDevices(), [] as DeviceRow[], "devices"),
  ]);
  const lines = new Map<string, VersionLine>();
  const line = (raw: string | null | undefined) => {
    const v = raw ? normVersion(raw) : "";
    if (!/^\d/.test(v)) return null;
    let l = lines.get(v);
    if (!l) lines.set(v, (l = { version: v, state: stateOf(v, latest), people: 0, pcs: 0, downloads: 0, release: null }));
    return l;
  };
  for (const p of people?.versions ?? []) {
    const l = line(p.version);
    if (l) l.people += p.people;
  }
  for (const d of devices.map(pcRow)) {
    const l = line(versionOn(d, appId));
    if (l) l.pcs++;
  }
  for (const dv of overview?.downloadVersions ?? []) {
    const l = line(dv.version);
    if (l) l.downloads += dv.count;
  }
  for (const r of overview?.releases ?? []) {
    const l = line(r.version);
    if (l) l.release = { title: r.title, releasedAt: new Date(r.releasedAt).toISOString() };
  }
  if (latest) line(latest);
  const rows = [...lines.values()].sort((a, b) => compareVersions(b.version, a.version));
  return { latest, rows };
}
