// Admin: the address of every screen (docs/ADMIN-REDESIGN.md, section 3).
//
// The old admin was one page with the screen in the hash (/admin#releases) and its part in memory.
// Each of those screens now has an address of its own; a menu id is "<section>" or
// "<section>:<part>" (releases:roadpro, settings:security), as the menu and the tabs use them.
// Kept free of server imports: the menu, the search and the pages all use it.

/** The menu's sections, and the address each one opens */
export const SECTION_PATHS = {
  overview: "/admin",
  usage: "/admin/usage",
  payments: "/admin/payments",
  users: "/admin/people",
  activities: "/admin/activity",
  downloads: "/admin/downloads",
  files: "/admin/files",
  conversions: "/admin/points",
  excel: "/admin/apps/excel-to-kml",
  traverse: "/admin/apps/traverse",
  slope: "/admin/apps/slope",
  autodraft: "/admin/apps/auto-draft",
  roadpro: "/admin/apps/roadpro",
  pfm: "/admin/apps/folder-manager",
  toolkit: "/admin/toolkit",
  releases: "/admin/releases",
  reviews: "/admin/reviews",
  messages: "/admin/messages",
  mail: "/admin/email",
  settings: "/admin/settings",
  log: "/admin/log",
} as const;

export type AdminSectionId = keyof typeof SECTION_PATHS;
export const SECTION_IDS = Object.keys(SECTION_PATHS) as AdminSectionId[];

/** Sections whose part is a query parameter (?app=roadpro); the others take it as a path segment */
const PART_AS_QUERY = new Set<AdminSectionId>(["activities", "downloads", "files", "releases", "reviews"]);
/** Sections whose part is the next path segment (/admin/settings/security, /admin/toolkit/pcs) */
const PART_AS_PATH = new Set<AdminSectionId>(["settings", "toolkit"]);

const isSection = (s: string): s is AdminSectionId => Object.prototype.hasOwnProperty.call(SECTION_PATHS, s);

/** "releases:roadpro" → "/admin/releases?app=roadpro"; an unknown id → "/admin" */
export function adminPath(id: string): string {
  const [section, part = ""] = id.split(":");
  if (!isSection(section)) return "/admin";
  const base = SECTION_PATHS[section];
  if (!part) return base;
  if (PART_AS_QUERY.has(section)) return `${base}?app=${encodeURIComponent(part)}`;
  if (PART_AS_PATH.has(section)) return `${base}/${encodeURIComponent(part)}`;
  return base;
}

export interface AdminScreen {
  section: AdminSectionId;
  /** the part of it ("" for the section itself) */
  part: string;
}

/**
 * Which screen an address shows: "/admin/releases", { app: "roadpro" } → releases:roadpro. Pages of
 * their own (a person: /admin/people/123/files) give their section, so the menu marks it.
 * null: no such screen.
 */
export function adminScreen(pathname: string, search: URLSearchParams | Record<string, string | string[] | undefined> = {}): AdminScreen | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/admin") return { section: "overview", part: "" };
  const get = (k: string) => {
    const v = search instanceof URLSearchParams ? search.get(k) : search[k];
    return (Array.isArray(v) ? v[0] : v) || "";
  };
  // longest first, so /admin/apps/traverse wins over a shorter address
  const sections = SECTION_IDS.filter((s) => s !== "overview").sort((a, b) => SECTION_PATHS[b].length - SECTION_PATHS[a].length);
  for (const section of sections) {
    const base = SECTION_PATHS[section];
    if (path !== base && !path.startsWith(`${base}/`)) continue;
    const rest = path.slice(base.length + 1);
    if (PART_AS_QUERY.has(section)) return rest ? null : { section, part: get("app") };
    if (PART_AS_PATH.has(section)) return rest.includes("/") ? null : { section, part: decodeURIComponent(rest) };
    // the people pages are pages of their own (app/admin/people)
    if (section === "users") return { section, part: "" };
    return rest ? null : { section, part: "" };
  }
  return null;
}

/** The old addresses (/admin#mail): the hash → the new address, or null when it isn't one */
export function pathFromHash(hash: string): string | null {
  const id = hash.replace(/^#/, "");
  return id && isSection(id) ? adminPath(id) : null;
}

/** A person's page, or one part of it (/admin/people/123/downloads) */
export const personPath = (id: string, tab = "") => `/admin/people/${encodeURIComponent(id)}${tab ? `/${tab}` : ""}`;
