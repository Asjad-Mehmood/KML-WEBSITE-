import type { Metadata } from "next";
import { Download } from "lucide-react";
import AddPerson from "@/components/admin/people/AddPerson";
import PeopleFilters from "@/components/admin/people/PeopleFilters";
import PeopleTable, { type PersonRow } from "@/components/admin/people/PeopleTable";
import Pager from "@/components/admin/ui/Pager";
import StatCard from "@/components/admin/ui/StatCard";
import { DOWNLOAD_APPS, listSurveyors, surveyorSummary } from "@/lib/admin/adminPeople";
import { PEOPLE_PAGE, isFiltered, peopleHref, peopleQuery, type PeopleQuery } from "@/lib/admin/queries/peopleFilter";
import { requireAdmin } from "@/lib/admin/session";

// Admin → People: every account, filtered, sorted and paged on the server (lib/admin/adminPeople.ts);
// the filters are in the address. A person opens in the quick view, or on their own page.
export const metadata: Metadata = { title: "People · Admin" };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function PeoplePage({ searchParams }: { searchParams: Search }) {
  const admin = await requireAdmin();
  const query = peopleQuery(await searchParams);
  const { raw, page, sort, filter } = query;
  const [list, s] = await Promise.all([listSurveyors(filter, sort, (page - 1) * PEOPLE_PAGE, PEOPLE_PAGE), surveyorSummary()]);
  const rows = JSON.parse(JSON.stringify(list.rows)) as PersonRow[];

  // each number filters the list (and a second click on the same one clears it)
  const only = (set: PeopleQuery["raw"]) => peopleHref({ sort: raw.sort, ...set });
  const is = (set: PeopleQuery["raw"]) => Object.entries(set).every(([k, v]) => raw[k as keyof typeof raw] === v) && Object.keys(set).length > 0;
  const tile = (set: PeopleQuery["raw"]) => ({ href: is(set) ? only({}) : only(set), on: is(set) });
  const csv = `/api/admin/surveyors?${new URLSearchParams({ ...(Object.fromEntries(Object.entries(raw).filter(([, v]) => v)) as Record<string, string>), format: "csv" })}`;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <StatCard label="Accounts" value={s.total} sub={`${s.admins} admin${s.admins === 1 ? "" : "s"}`} href={only({})} on={!isFiltered(raw)} />
        <StatCard label="New" value={s.new30} sub={`in 30 days · ${s.new7} this week`} {...tile({ joined: "30" })} />
        <StatCard label="Signed in, 30 days" value={s.active30} sub={`${s.total ? Math.round((s.active30 / s.total) * 100) : 0}% of accounts`} {...tile({ active: "30" })} />
        <StatCard label="Downloaded something" value={s.downloaders} sub={`${(s.total - s.downloaders).toLocaleString()} never did`} {...tile({ downloaded: "yes" })} />
        <StatCard label="Email confirmed" value={s.confirmed} sub={`${s.waiting} waiting`} {...tile({ email: "confirmed" })} />
        <StatCard label="Blocked" value={s.blocked} sub={s.blocked ? "can't sign in" : "none"} {...tile({ kind: "blocked" })} />
      </div>

      <div className="flex flex-wrap items-start gap-3">
        <div className="flex-1 min-w-0">
          <PeopleFilters raw={raw} apps={DOWNLOAD_APPS.map(({ id, name }) => ({ id, name }))} countries={s.countries.map(([c]) => c)} total={list.total} />
        </div>
        <div className="flex items-center gap-2">
          <a href={csv} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold" download>
            <Download className="w-4 h-4" aria-hidden /> Export
          </a>
          <AddPerson />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <PeopleTable key={`${peopleHref(raw, page)}`} rows={rows} me={admin.id} filtered={isFiltered(raw)} />
        <Pager page={page} size={PEOPLE_PAGE} total={list.total} href={(p) => peopleHref(raw, p)} />
      </div>
    </div>
  );
}
