// Admin → PCs with the Survey Toolkit: the filters and the table, for /admin/pcs and for one app's
// PCs (/admin/apps/[app]/pcs). Read and paged on the server; every PC, person and program is a link.
import Link from "next/link";
import FilterBar from "@/components/admin/ui/FilterBar";
import Pager from "@/components/admin/ui/Pager";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { PersonLink } from "@/components/admin/ui/EntityLink";
import { APP_LOOK, ago, one, withParams } from "@/components/admin/apps/meta";
import { APP_DEFS, appDef } from "@/lib/products/appOverview";
import { PAGE, listPcs, stateOf, versionOn } from "@/lib/admin/queries/apps";
import { appPath, pcPath } from "@/lib/admin/routes";

type Search = Record<string, string | string[] | undefined>;

export default async function PcList({ base, sp, app }: { base: string; sp: Search; app?: string }) {
  const forApp = app || one(sp, "app");
  const r = await listPcs({
    q: one(sp, "q"),
    app: forApp || undefined,
    version: one(sp, "version"),
    status: forApp ? one(sp, "status") : "",
    seen: Number(one(sp, "seen")) || undefined,
    page: Number(one(sp, "page")) || 1,
  });
  const name = forApp ? (appDef(forApp)?.name ?? forApp) : "";
  return (
    <div className="space-y-4">
      <FilterBar
        search="PC, person or email"
        total={r.total}
        noun={["PC", "PCs"]}
        selects={[
          ...(app ? [] : [{ key: "app", label: "Program", options: [["", "Any program"] as [string, string], ...APP_DEFS.map((a): [string, string] => [a.id, `With ${a.name}`])] }]),
          ...(forApp ? [{ key: "status", label: "Version", options: [["", "Any version"], ["current", "Up to date"], ["behind", "Older version"]] as [string, string][] }] : []),
          { key: "seen", label: "Seen", options: [["", "Seen any time"], ["7", "In the last 7 days"], ["30", "In the last 30 days"], ["-30", "Not for 30+ days"], ["-90", "Not for 90+ days"]] },
        ]}
      />
      {forApp && r.latest && (
        <p className="text-xs text-slate-400">
          Newest {name}: <span className="font-mono font-semibold text-slate-200">v{r.latest}</span>
        </p>
      )}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/60 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">PC</th>
                <th className="px-3 py-3">Person</th>
                <th className="px-3 py-3">{forApp ? name : "Toolkit"}</th>
                <th className="px-3 py-3 hidden lg:table-cell">Programs on it</th>
                <th className="px-3 py-3 hidden sm:table-cell">Last seen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {r.rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                    {r.all ? "No PC matches." : "No PC has reported yet: a PC shows here once someone signs in to the Survey Toolkit on it."}
                  </td>
                </tr>
              )}
              {r.rows.map((pc) => {
                const v = forApp ? versionOn(pc, forApp) : pc.toolkitVersion;
                const tools = Object.entries(pc.tools).filter(([, x]) => x);
                return (
                  <tr key={pc.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <Link href={pcPath(pc.id)} className="font-bold text-white hover:text-blue-400">
                        {pc.name || "A PC"}
                      </Link>
                      <span className="block text-[11px] text-slate-500">{pc.windows || "Windows"}</span>
                    </td>
                    <td className="px-3 py-3">
                      {pc.userId ? (
                        <PersonLink id={pc.userId} className="text-slate-200 hover:text-blue-400 font-semibold">
                          {pc.userName || pc.email || "Someone"}
                        </PersonLink>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                      {pc.email && <span className="block text-[11px] text-slate-500">{pc.email}</span>}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="font-mono font-semibold text-slate-200 mr-2">{v ? `v${v}` : "—"}</span>
                      {forApp && <StatusBadge status={stateOf(v, r.latest)} />}
                    </td>
                    <td className="px-3 py-3 hidden lg:table-cell">
                      <span className="flex flex-wrap gap-1 max-w-[320px]">
                        {tools.length === 0 && <span className="text-xs text-slate-500">None through the Toolkit</span>}
                        {tools.map(([t, ver]) => (
                          <Link key={t} href={appPath(t, "pcs")} className={`px-1.5 py-0.5 rounded border border-slate-700 text-[10.5px] hover:border-slate-500 ${APP_LOOK[t]?.tone ?? "text-slate-300"}`}>
                            {appDef(t)?.name ?? t} <span className="font-mono text-slate-400">{ver}</span>
                          </Link>
                        ))}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-400 whitespace-nowrap hidden sm:table-cell">{ago(pc.lastSeen)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pager page={r.page} size={PAGE} total={r.total} href={(n) => withParams(base, sp, { page: n })} />
      </div>
    </div>
  );
}
