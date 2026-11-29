import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import FilterBar from "@/components/admin/ui/FilterBar";
import Pager from "@/components/admin/ui/Pager";
import StatCard from "@/components/admin/ui/StatCard";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { PersonLink } from "@/components/admin/ui/EntityLink";
import { ago, one, withParams } from "@/components/admin/apps/meta";
import { PAGE, appPeople } from "@/lib/admin/queries/apps";
import { appDef } from "@/lib/products/appOverview";
import { appPath } from "@/lib/admin/routes";
import { requireAdmin } from "@/lib/admin/session";

// Admin → an app → People and versions: everyone we know has it, and which version: what the app
// itself reports, else the Survey Toolkit on their PC, else their last download
// (lib/products/versionsInUse.ts). The ones behind first.
type Props = { params: Promise<{ app: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${appDef((await params).app)?.name ?? "App"}: people · Admin` };
}

const SOURCE: Record<string, string> = { app: "The app told us", toolkit: "The Toolkit on their PC", download: "Their last download" };

export default async function AppPeoplePage({ params, searchParams }: Props) {
  await requireAdmin();
  const { app } = await params;
  const sp = await searchParams;
  const base = appPath(app, "people");
  const status = one(sp, "status");
  const r = await appPeople(app, { q: one(sp, "q"), version: one(sp, "version"), status, source: one(sp, "source"), page: Number(one(sp, "page")) || 1 });
  const href = (changes: Record<string, string | number | undefined>) => withParams(base, sp, { ...changes, page: undefined });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="People with it" value={r.all} sub={`newest v${r.latest || "—"}`} href={base} on={!status} />
        <StatCard label="Up to date" value={r.current} sub={r.all ? `${Math.round((r.current / r.all) * 100)}%` : undefined} href={href({ status: status === "current" ? "" : "current" })} on={status === "current"} />
        <StatCard label="Older version" value={r.behind} sub="can be told about the new one" href={href({ status: status === "behind" ? "" : "behind" })} on={status === "behind"} />
        <StatCard label="Versions in use" value={r.versions.length} href={appPath(app, "versions")} />
      </div>

      {r.versions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">Version</span>
          {r.versions.map((v) => {
            const on = one(sp, "version") === v.version;
            return (
              <Link
                key={v.version}
                href={href({ version: on ? "" : v.version })}
                aria-current={on ? "true" : undefined}
                className={`px-2 py-0.5 rounded-full border text-[11.5px] font-mono font-semibold ${on ? "bg-blue-600 border-blue-500 text-white" : v.behind ? "border-amber-500/40 text-amber-300" : "border-emerald-500/40 text-emerald-300"}`}
              >
                v{v.version} · {v.people}
              </Link>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-0">
          <FilterBar
            search="Name or email"
            total={r.total}
            noun={["person", "people"]}
            selects={[
              { key: "status", label: "Version", options: [["", "Any version"], ["current", "Up to date"], ["behind", "Older version"]] },
              { key: "source", label: "How we know", options: [["", "Known any way"], ["app", "The app told us"], ["toolkit", "The Toolkit on their PC"], ["download", "Their last download"]] },
            ]}
          />
        </div>
        {r.behind > 0 && (
          <Link href={`/admin/releases?app=${app}`} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold">
            <Mail className="w-4 h-4" aria-hidden /> Email the {r.behind} behind
          </Link>
        )}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/60 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Person</th>
                <th className="px-3 py-3">Version</th>
                <th className="px-3 py-3 hidden md:table-cell">How we know</th>
                <th className="px-3 py-3 hidden sm:table-cell">Seen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {r.rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-slate-500">
                    {r.all ? "No one matches." : "No one we know of has it yet: nobody downloaded it while signed in, and no app or Toolkit reported it."}
                  </td>
                </tr>
              )}
              {r.rows.map((p) => (
                <tr key={p.userId} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <PersonLink id={p.userId} className="font-bold text-white hover:text-blue-400">
                      {p.name || p.email}
                    </PersonLink>
                    <span className="block text-xs text-slate-400">{p.email}</span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <Link href={href({ version: p.version })} className="font-mono font-semibold text-slate-200 hover:underline mr-2">
                      v{p.version}
                    </Link>
                    <StatusBadge status={p.behind ? "behind" : "current"} />
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-400 hidden md:table-cell">
                    {p.source === "toolkit" ? (
                      <Link href={`${appPath(app, "pcs")}?q=${encodeURIComponent(p.email)}`} className="hover:underline">
                        {SOURCE.toolkit}
                      </Link>
                    ) : (
                      SOURCE[p.source]
                    )}
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-400 whitespace-nowrap hidden sm:table-cell">{ago(p.at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager page={r.page} size={PAGE} total={r.total} href={(n) => withParams(base, sp, { page: n })} />
      </div>
    </div>
  );
}
