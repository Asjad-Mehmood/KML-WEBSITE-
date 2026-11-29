import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import ReviewActions from "@/components/admin/reviews/ReviewActions";
import { REVIEW_STATE } from "@/components/admin/reviews/ReviewTable";
import Stars from "@/components/admin/reviews/Stars";
import CopyButton from "@/components/admin/ui/CopyButton";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { PersonLink } from "@/components/admin/ui/EntityLink";
import { REVIEW_APPS } from "@/components/admin/menus";
import { reviewDetail } from "@/lib/admin/queries/releases";
import { appPath, reviewPath } from "@/lib/admin/routes";
import { requireAdmin } from "@/lib/admin/session";

// Admin → a review: what they said, about which program and version, publish / hide / delete, and
// their other reviews.
type Params = { params: Promise<{ id: string }> };
export const metadata: Metadata = { title: "Review · Admin" };

export default async function ReviewPage({ params }: Params) {
  await requireAdmin();
  const d = await reviewDetail((await params).id);
  if (!d) notFound();
  const { review: r, others } = d;
  const app = REVIEW_APPS.find((a) => a.id === r.product);
  const [tone, word] = REVIEW_STATE[r.status] ?? ["unknown", r.status];
  return (
    <div className="space-y-5 max-w-3xl">
      <Link href={`/admin/reviews?app=${r.product}`} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white">
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden /> {app?.name ?? "Reviews"}
      </Link>
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Stars n={r.rating} />
          <Link href={app ? appPath(app.release) : "/admin/apps"} className="text-base font-bold text-white hover:text-blue-400">
            {app?.name ?? r.product}
          </Link>
          {r.version && (
            <Link href={app ? appPath(app.release, "versions") : "#"} className="font-mono text-xs text-slate-400 hover:underline">
              v{r.version}
            </Link>
          )}
          <StatusBadge status={tone} label={word} />
          <CopyButton label="Copy the link to this page" link className="ml-auto p-1.5" />
        </div>
        {r.needsALook && (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden /> Needs a look: it has a link, an address or words that shouldn&apos;t go on the site as they are.
          </p>
        )}
        {r.comment ? <p className="text-[15px] text-slate-200 whitespace-pre-line break-words">{r.comment}</p> : <p className="text-sm text-slate-500">No comment, stars only.</p>}
        <p className="text-xs text-slate-400">
          <PersonLink id={r.userId} className="font-semibold text-blue-400 hover:underline">
            {r.name || r.email || "Someone"}
          </PersonLink>
          {r.email ? ` · ${r.email}` : ""} · written {new Date(r.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}
          {r.updatedAt !== r.createdAt ? `, changed ${new Date(r.updatedAt).toLocaleDateString(undefined, { dateStyle: "medium" })}` : ""}
        </p>
        <ReviewActions id={r.id} status={r.status} />
      </section>
      {others.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-2">
          <h3 className="text-sm font-bold text-white">Their other reviews</h3>
          <ul className="divide-y divide-slate-800/60">
            {others.map((o) => (
              <li key={o.id} className="py-2">
                <Link href={reviewPath(o.id)} className="flex flex-wrap items-center gap-2 group">
                  <Stars n={o.rating} />
                  <span className="text-sm font-semibold text-slate-200 group-hover:text-blue-400">{REVIEW_APPS.find((a) => a.id === o.product)?.name ?? o.product}</span>
                  <StatusBadge status={(REVIEW_STATE[o.status] ?? ["unknown"])[0]} label={(REVIEW_STATE[o.status] ?? ["", o.status])[1]} />
                </Link>
                {o.comment && <p className="text-[13px] text-slate-400 line-clamp-2">{o.comment}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
