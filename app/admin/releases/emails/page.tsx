import type { Metadata } from "next";
import Link from "next/link";
import FilterBar from "@/components/admin/ui/FilterBar";
import Pager from "@/components/admin/ui/Pager";
import RunBadge from "@/components/admin/releases/RunBadge";
import { one, withParams } from "@/components/admin/apps/meta";
import { PAGE, RELEASE_APP_LIST, runList } from "@/lib/admin/queries/releases";
import { releasePath, runPath } from "@/lib/admin/routes";
import { requireAdmin } from "@/lib/admin/session";

// Admin → Releases → Emails sent: every release email and review request, newest first. Each opens
// its own page: progress, every recipient, pause / carry on / stop, send again to the failed ones.
export const metadata: Metadata = { title: "Release emails · Admin" };

const AUDIENCE: Record<string, string> = { app: "The app's users", all: "Everyone", behind: "People on an older version" };

export default async function RunsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const r = await runList({ app: one(sp, "app"), kind: one(sp, "kind"), status: one(sp, "status"), page: Number(one(sp, "page")) || 1 });
  return (
    <div className="space-y-4">
      <FilterBar
        total={r.total}
        noun={["email", "emails"]}
        selects={[
          { key: "app", label: "App", options: [["", "Every app"], ...RELEASE_APP_LIST.map((a): [string, string] => [a.id, a.name])] },
          { key: "kind", label: "Kind", options: [["", "Releases and review requests"], ["release", "Release emails"], ["review", "Review requests"]] },
          { key: "status", label: "State", options: [["", "Any state"], ["sending", "Going out"], ["paused", "Paused"], ["done", "Finished"]] },
        ]}
      />
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/60 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-3 py-3 hidden md:table-cell">To</th>
                <th className="px-3 py-3">State</th>
                <th className="px-3 py-3 hidden sm:table-cell">Started</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {r.rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-slate-500">
                    No email matches.
                  </td>
                </tr>
              )}
              {r.rows.map((b) => (
                <tr key={b.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <Link href={runPath(b.id)} className="font-bold text-white hover:text-blue-400">
                      {b.subject}
                    </Link>
                    <span className="block text-[11px] text-slate-500">
                      {b.kind === "review" ? "Review request" : "Release email"} ·{" "}
                      <Link href={releasePath(b.releaseId)} className="hover:underline">
                        {b.appName} v{b.version}
                      </Link>
                    </span>
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-400 hidden md:table-cell">{b.kind === "review" ? "The app's users" : (AUDIENCE[b.audience] ?? b.audience)}</td>
                  <td className="px-3 py-3">
                    <RunBadge status={b.status} sent={b.sent} total={b.total} failed={b.failed} />
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-400 whitespace-nowrap hidden sm:table-cell">
                    {new Date(b.createdAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    <span className="block text-[11px] text-slate-500">by {b.createdBy}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager page={r.page} size={PAGE} total={r.total} href={(n) => withParams("/admin/releases/emails", sp, { page: n })} />
      </div>
    </div>
  );
}
