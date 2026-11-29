// Admin → People: the list's filters, sort and page, read from the address (/admin/people?email=waiting&page=2)
// and written back to it. Kept free of server imports: the filter bar uses it too.
import type { SurveyorFilter } from "@/lib/admin/adminPeople";

export const PEOPLE_PAGE = 50;
export const PEOPLE_SORTS = ["newest", "oldest", "active", "inactive", "downloads", "name"] as const;
/** The address's filter names, in the order the bar shows them */
export const PEOPLE_KEYS = ["q", "email", "kind", "app", "downloaded", "joined", "active", "country"] as const;
export type PeopleKey = (typeof PEOPLE_KEYS)[number];

type Search = Record<string, string | string[] | undefined> | URLSearchParams;
const one = (s: Search, k: string) => {
  const v = s instanceof URLSearchParams ? s.get(k) : s[k];
  return ((Array.isArray(v) ? v[0] : v) || "").trim();
};
const pick = (v: string, ok: readonly string[]) => (ok.includes(v) ? v : "");

export interface PeopleQuery {
  filter: SurveyorFilter;
  sort: (typeof PEOPLE_SORTS)[number];
  page: number;
  /** the filters as they are in the address, for the bar and the links */
  raw: Partial<Record<PeopleKey | "sort", string>>;
}

export function peopleQuery(s: Search): PeopleQuery {
  const raw: PeopleQuery["raw"] = {
    q: one(s, "q").slice(0, 120),
    email: pick(one(s, "email"), ["confirmed", "waiting", "older"]),
    kind: pick(one(s, "kind"), ["admin", "blocked", "full"]),
    app: one(s, "app").slice(0, 40),
    downloaded: pick(one(s, "downloaded"), ["yes", "no"]),
    joined: /^\d{1,4}$/.test(one(s, "joined")) ? one(s, "joined") : "",
    active: /^-?\d{1,4}$/.test(one(s, "active")) ? one(s, "active") : "",
    country: one(s, "country").slice(0, 60),
    sort: pick(one(s, "sort"), PEOPLE_SORTS),
  };
  const page = Math.max(1, Math.min(10000, Math.floor(Number(one(s, "page")) || 1)));
  return {
    raw,
    page,
    sort: (raw.sort || "newest") as PeopleQuery["sort"],
    filter: {
      q: raw.q || undefined,
      email: raw.email || undefined,
      kind: raw.kind || undefined,
      app: raw.app || undefined,
      downloaded: raw.downloaded || undefined,
      joined: Number(raw.joined) || undefined,
      active: Number(raw.active) || undefined,
      country: raw.country || undefined,
    },
  };
}

/** The list's address with these filters (empty values left out; page 1 left out) */
export function peopleHref(raw: PeopleQuery["raw"], page = 1): string {
  const p = new URLSearchParams();
  for (const k of [...PEOPLE_KEYS, "sort"] as const) if (raw[k]) p.set(k, raw[k]!);
  if (page > 1) p.set("page", String(page));
  const q = p.toString();
  return `/admin/people${q ? `?${q}` : ""}`;
}

export const isFiltered = (raw: PeopleQuery["raw"]) => PEOPLE_KEYS.some((k) => raw[k]);
