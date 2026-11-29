import type { Metadata } from "next";
import Link from "next/link";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { appVersions } from "@/lib/admin/queries/apps";
import { appDef } from "@/lib/products/appOverview";
import { appPath } from "@/lib/admin/routes";
import { requireAdmin } from "@/lib/admin/session";

// Admin → an app → Versions: every version we know of, newest first: how many people have it, on
// how many Toolkit PCs, how often it was downloaded this year, and its release. Each number opens
// the list behind it.
type Props = { params: Promise<{ app: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${appDef((await params).app)?.name ?? "App"}: versions · Admin` };
}

function Count({ n, href }: { n: number; href: string }) {
  return n ? (
    <Link href={href} className="font-bold tabular-nums text-blue-400 hover:underline">
      {n.toLocaleString()}
    </Link>
  ) : (
    <span className="text-slate-600">0</span>
  );
}

export default async function AppVersionsPage({ params }: Props) {
  await requireAdmin();
  const { app } = await params;
  const { latest, rows } = await appVersions(app);
  const max = Math.max(1, ...rows.map((r) => r.people + r.pcs));
  const q = (v: string) => `?version=${encodeURIComponent(v)}`;
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">
        Newest: <span className="font-mono font-semibold text-slate-200">{latest ? `v${latest}` : "not known"}</span>. People count once, with the version we know best (what the app reports, else their PC, else their last download).
      </p>
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/60 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Version</th>
                <th className="px-3 py-3 text-right">People</th>
                <th className="px-3 py-3 text-right">PCs</th>
                <th className="px-3 py-3 text-right hidden sm:table-cell">Downloads, a year</th>
                <th className="px-3 py-3 hidden md:table-cell">Release</th>
                <th className="px-3 py-3 hidden lg:table-cell w-1/4">
                  <span className="sr-only">Share</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                    No version known yet.
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.version} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="font-mono font-bold text-white mr-2">v{r.version}</span>
                    <StatusBadge status={r.state} label={r.version === latest ? "Newest" : undefined} />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <Count n={r.people} href={appPath(app, "people") + q(r.version)} />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <Count n={r.pcs} href={appPath(app, "pcs") + q(r.version)} />
                  </td>
                  <td className="px-3 py-3 text-right hidden sm:table-cell">
                    <Count n={r.downloads} href={`/admin/downloads?app=${app}`} />
                  </td>
                  <td className="px-3 py-3 text-xs hidden md:table-cell">
                    {r.release ? (
                      <Link href={`/admin/releases?app=${app}`} className="text-slate-200 hover:underline">
                        {r.release.title || `Version ${r.version}`}
                        <span className="block text-[11px] text-slate-500">{new Date(r.release.releasedAt).toLocaleDateString(undefined, { dateStyle: "medium" })}</span>
                      </Link>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3 hidden lg:table-cell">
                    <span className="block h-2 rounded-full bg-slate-800 overflow-hidden">
                      <span className={`block h-full ${r.state === "behind" ? "bg-amber-400" : "bg-emerald-400"}`} style={{ width: `${Math.round(((r.people + r.pcs) / max) * 100)}%` }} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
