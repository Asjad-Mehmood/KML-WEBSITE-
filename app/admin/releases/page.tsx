import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import FilterBar from "@/components/admin/ui/FilterBar";
import Pager from "@/components/admin/ui/Pager";
import StatCard from "@/components/admin/ui/StatCard";
import RunBadge from "@/components/admin/releases/RunBadge";
import { one, withParams } from "@/components/admin/apps/meta";
import { PAGE, RELEASE_APP_LIST, releaseList } from "@/lib/admin/queries/releases";
import { appPath, releasePath, runPath } from "@/lib/admin/routes";
import { requireAdmin } from "@/lib/admin/session";

// Admin → Releases: every release of every app (?app= for one), newest first, with its last email.
// A release opens its own page: what it says, emailing it, who has updated.
export const metadata: Metadata = { title: "Releases · Admin" };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function ReleasesPage({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const sp = await searchParams;
  const app = one(sp, "app");
  const r = await releaseList({ app, q: one(sp, "q"), emailed: one(sp, "emailed"), page: Number(one(sp, "page")) || 1 });
  const href = (c: Record<string, string>) => withParams("/admin/releases", sp, { ...c, page: undefined });
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Releases" value={r.all} sub={app ? RELEASE_APP_LIST.find((a) => a.id === app)?.name : "every app"} href={href({ emailed: "" })} on={!one(sp, "emailed")} />
        <StatCard label="Never emailed" value={r.never} sub="releases no one was told about" href={href({ emailed: "never" })} on={one(sp, "emailed") === "never"} />
        <StatCard label="Emails going out" value={r.sending} sub="right now" href={`/admin/releases/emails?status=sending`} />
        <StatCard label="Emails paused" value={r.paused} sub={r.paused ? "waiting for you or the next day" : "none"} href={`/admin/releases/emails?status=paused`} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-0">
          <FilterBar
            search="Version or title"
            total={r.total}
            noun={["release", "releases"]}
            selects={[
              { key: "app", label: "App", options: [["", "Every app"], ...RELEASE_APP_LIST.map((a): [string, string] => [a.id, a.name])] },
              { key: "emailed", label: "Emailed", options: [["", "Emailed or not"], ["never", "Never emailed"], ["sending", "Email going out"], ["paused", "Email paused"], ["done", "Emailed"]] },
            ]}
          />
        </div>
        <Link href={`/admin/releases/manage${app ? `?app=${app}` : ""}`} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold">
          <Plus className="w-4 h-4" aria-hidden /> Add or import a release
        </Link>
      </div>
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/60 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Release</th>
                <th className="px-3 py-3 hidden sm:table-cell">App</th>
                <th className="px-3 py-3 hidden md:table-cell">Released</th>
                <th className="px-3 py-3">Email</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {r.rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-slate-500">
                    No release matches.
                  </td>
                </tr>
              )}
              {r.rows.map((x) => (
                <tr key={x.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <Link href={releasePath(x.id)} className="font-bold text-white hover:text-blue-400">
                      <span className="font-mono mr-2">v{x.version}</span>
                      {x.title}
                    </Link>
                    <span className="block sm:hidden text-[11px] text-slate-500">{x.appName}</span>
                  </td>
                  <td className="px-3 py-3 hidden sm:table-cell">
                    <Link href={appPath(x.app)} className="text-xs text-slate-300 hover:underline">
                      {x.appName}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-400 whitespace-nowrap hidden md:table-cell">{new Date(x.releasedAt).toLocaleDateString(undefined, { dateStyle: "medium" })}</td>
                  <td className="px-3 py-3">
                    {x.email ? (
                      <Link href={runPath(x.email.id)} className="hover:opacity-80">
                        <RunBadge status={x.email.status} sent={x.email.sent} total={x.email.total} failed={x.email.failed} />
                      </Link>
                    ) : (
                      <Link href={releasePath(x.id)} className="text-xs font-semibold text-blue-400 hover:underline">
                        Not emailed · email it
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager page={r.page} size={PAGE} total={r.total} href={(n) => withParams("/admin/releases", sp, { page: n })} />
      </div>
    </div>
  );
}
