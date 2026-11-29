import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import EmailRelease from "@/components/admin/releases/EmailRelease";
import ReleaseEditor from "@/components/admin/releases/ReleaseEditor";
import RunBadge from "@/components/admin/releases/RunBadge";
import Stars from "@/components/admin/reviews/Stars";
import CopyButton from "@/components/admin/ui/CopyButton";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { releaseDetail } from "@/lib/admin/queries/releases";
import { appPath, releasePath, reviewPath, runPath } from "@/lib/admin/routes";
import { requireAdmin } from "@/lib/admin/session";

// Admin → a release: what its email says, editing it, emailing it (to whom, how many), every email
// about it, who has updated to it, and the reviews of this version.
type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const d = await releaseDetail((await params).id).catch(() => null);
  return { title: d ? `${d.release.appName} ${d.release.version} · Admin` : "Release · Admin" };
}

const card = "rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3";
const h3 = "text-sm font-bold text-white";

export default async function ReleasePage({ params }: Params) {
  await requireAdmin();
  const d = await releaseDetail((await params).id);
  if (!d) notFound();
  const { release: r, preview, broadcasts, audience, adoption, reviews, prev, next } = d;
  const pct = adoption.known ? Math.round((adoption.updated / adoption.known) * 100) : 0;
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link href={`/admin/releases?app=${r.app}`} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white">
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden /> {r.appName} releases
        </Link>
        <span className="flex gap-1">
          {prev && (
            <Link href={releasePath(prev.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800">
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden /> v{prev.version}
            </Link>
          )}
          {next && (
            <Link href={releasePath(next.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800">
              v{next.version} <ChevronRight className="w-3.5 h-3.5" aria-hidden />
            </Link>
          )}
        </span>
      </div>
      <header className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-400">
            <Link href={appPath(r.app)} className="hover:underline">
              {r.appName}
            </Link>{" "}
            · released {new Date(r.releasedAt).toLocaleDateString(undefined, { dateStyle: "long" })}
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex flex-wrap items-center gap-2">
            <span className="font-mono">v{r.version}</span> {r.title}
            <CopyButton label="Copy the link to this page" link className="p-1.5" />
          </h2>
        </div>
        <ReleaseEditor id={r.id} initial={{ app: r.app, version: r.version, releasedAt: r.releasedAt.slice(0, 10), title: r.title, notes: r.notes, link: r.link, linkLabel: r.linkLabel }} />
      </header>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-5">
          <section className={card}>
            <h3 className={h3}>What the email says</h3>
            {preview ? (
              <>
                <p className="text-[15px] font-bold text-white">{preview.title}</p>
                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-300">
                  {preview.notes.map((n, i) => (
                    <li key={i}>{n.replace(/^[-*•]\s*/, "")}</li>
                  ))}
                </ul>
                <a href={preview.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:underline">
                  {preview.linkLabel || "Its page"} <ExternalLink className="w-3 h-3" aria-hidden />
                </a>
              </>
            ) : (
              <p className="text-sm text-slate-400">Couldn&apos;t build the email.</p>
            )}
          </section>

          <section className={card}>
            <h3 className={h3}>Emails about it</h3>
            {broadcasts.length === 0 ? (
              <p className="text-sm text-slate-400">Not emailed yet.</p>
            ) : (
              <ul className="divide-y divide-slate-800/60 -mx-5">
                {broadcasts.map((b) => (
                  <li key={b.id} className="px-5 py-2.5 flex flex-wrap items-center gap-2">
                    <Link href={runPath(b.id)} className="text-sm font-semibold text-slate-200 hover:text-blue-400 flex-1 min-w-0 truncate">
                      {b.kind === "review" ? "Review request" : b.audience === "all" ? "To everyone" : b.audience === "behind" ? "To people on an older version" : `To ${r.appName}'s users`}
                    </Link>
                    <RunBadge status={b.status} sent={b.sent} total={b.total} failed={b.failed} />
                    <span className="text-[11px] text-slate-500 whitespace-nowrap">{new Date(b.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={card}>
            <h3 className={h3}>Reviews of v{r.version}</h3>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-400">None yet.</p>
            ) : (
              <ul className="divide-y divide-slate-800/60 -mx-5">
                {reviews.slice(0, 20).map((v) => (
                  <li key={v.id} className="px-5 py-2.5">
                    <Link href={reviewPath(v.id)} className="flex flex-wrap items-center gap-2 group">
                      <Stars n={v.rating} />
                      <span className="text-sm font-semibold text-slate-200 group-hover:text-blue-400">{v.name || v.email}</span>
                      <StatusBadge status={v.status === "published" ? "current" : v.status === "hidden" ? "unknown" : "behind"} label={v.status === "pending" ? "Waiting" : v.status === "published" ? "Published" : "Hidden"} />
                    </Link>
                    {v.comment && <p className="text-[13px] text-slate-400 line-clamp-2">{v.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="lg:col-span-2 space-y-5">
          <section className={card}>
            <h3 className={h3}>Email it</h3>
            <EmailRelease id={r.id} appName={r.appName} counts={audience} />
          </section>
          <section className={card}>
            <h3 className={h3}>Who has it</h3>
            <p className="text-3xl font-extrabold text-white tabular-nums">{pct}%</p>
            <p className="text-xs text-slate-400">
              {adoption.updated.toLocaleString()} of the {adoption.known.toLocaleString()} people we know have {r.appName} are on v{r.version} or newer.
            </p>
            <span className="block h-2 rounded-full bg-slate-800 overflow-hidden">
              <span className="block h-full bg-emerald-400" style={{ width: `${pct}%` }} />
            </span>
            <p className="flex flex-wrap gap-3 text-xs">
              <Link href={`${appPath(r.app, "people")}?status=behind`} className="font-semibold text-blue-400 hover:underline">
                The ones behind
              </Link>
              <Link href={appPath(r.app, "versions")} className="font-semibold text-blue-400 hover:underline">
                Every version
              </Link>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
