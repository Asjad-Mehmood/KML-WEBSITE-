import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import RunLive from "@/components/admin/releases/RunLive";
import CopyButton from "@/components/admin/ui/CopyButton";
import FilterBar from "@/components/admin/ui/FilterBar";
import Pager from "@/components/admin/ui/Pager";
import StatCard from "@/components/admin/ui/StatCard";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { PersonLink } from "@/components/admin/ui/EntityLink";
import { one, withParams } from "@/components/admin/apps/meta";
import { PAGE, runDetail } from "@/lib/admin/queries/releases";
import { appPath, releasePath, runPath } from "@/lib/admin/routes";
import { requireAdmin } from "@/lib/admin/session";

// Admin → an email run (a release email or a review request): its progress, live, and every
// recipient with how it went (each linked to their account).
type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await runDetail((await params).id).catch(() => null);
  return { title: d ? `${d.run.subject} · Admin` : "Email · Admin" };
}

const AUDIENCE: Record<string, string> = { app: "the app's users", all: "everyone", behind: "people on an older version" };
const STATE: Record<string, [string, string]> = { pending: ["unknown", "Waiting"], sending: ["updated", "Sending"], sent: ["current", "Sent"], failed: ["failed", "Failed"] };

export default async function RunPage({ params, searchParams }: Props) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const status = one(sp, "status");
  const d = await runDetail(id, { status, q: one(sp, "q"), page: Number(one(sp, "page")) || 1 });
  if (!d) notFound();
  const { run, release, counts } = d;
  const base = runPath(id);
  const tile = (s: string) => ({ href: withParams(base, sp, { status: status === s ? "" : s, page: undefined }), on: status === s });
  return (
    <div className="space-y-5">
      <Link href="/admin/releases/emails" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white">
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden /> Emails sent
      </Link>
      <header>
        <p className="text-xs font-semibold text-slate-400">
          {run.kind === "review" ? "Review request" : "Release email"} to {run.kind === "review" ? "the app's users" : (AUDIENCE[run.audience] ?? run.audience)} ·{" "}
          <Link href={appPath(release.app)} className="hover:underline">
            {release.appName}
          </Link>{" "}
          <Link href={releasePath(release.id)} className="font-mono hover:underline">
            v{release.version}
          </Link>{" "}
          · started {new Date(run.createdAt).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })} by {run.createdBy}
        </p>
        <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-1">
          {run.subject} <CopyButton label="Copy the link to this page" link className="p-1.5" />
        </h2>
      </header>
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <RunLive initial={{ id: run.id, status: run.status, total: run.total, sent: run.sent, failed: run.failed, lastError: run.lastError }} />
      </section>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Sent" value={counts.sent} {...tile("sent")} />
        <StatCard label="Waiting" value={counts.pending} {...tile("pending")} />
        <StatCard label="Failed" value={counts.failed} {...tile("failed")} />
      </div>
      <FilterBar search="Name or email" total={d.total} noun={["person", "people"]} />
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/60 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Person</th>
                <th className="px-3 py-3">State</th>
                <th className="px-3 py-3 hidden sm:table-cell">Sent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {d.rows.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-slate-500">
                    No one here.
                  </td>
                </tr>
              )}
              {d.rows.map((p) => (
                <tr key={p.id} className={p.status === "failed" ? "bg-rose-500/5" : "hover:bg-slate-800/30"}>
                  <td className="px-4 py-3">
                    {p.userId ? (
                      <PersonLink id={p.userId} className="font-semibold text-white hover:text-blue-400">
                        {p.name || p.email}
                      </PersonLink>
                    ) : (
                      <span className="font-semibold text-white">{p.name || p.email}</span>
                    )}
                    <span className="block text-xs text-slate-400">{p.email}</span>
                    {p.error && <span className="block text-[11.5px] text-rose-300 break-words">{p.error}</span>}
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge status={STATE[p.status]?.[0] ?? p.status} label={STATE[p.status]?.[1]} />
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-400 whitespace-nowrap hidden sm:table-cell">
                    {p.sentAt ? new Date(p.sentAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager page={d.page} size={PAGE} total={d.total} href={(n) => withParams(base, sp, { page: n })} />
      </div>
    </div>
  );
}
