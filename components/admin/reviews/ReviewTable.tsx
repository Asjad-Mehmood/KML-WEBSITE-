"use client";

// Admin → Reviews: one page of reviews (read on the server). Tick some and publish, hide, send back
// or delete them together, or act on one; the person and the version are links.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckSquare, Eye, EyeOff, Loader2, RotateCcw, Square, Trash2 } from "lucide-react";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import Stars from "@/components/admin/reviews/Stars";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { PersonLink } from "@/components/admin/ui/EntityLink";
import { moderateReviews } from "@/lib/admin/actions/releases";
import { appPath, reviewPath } from "@/lib/admin/routes";

export interface ReviewRow {
  id: string;
  userId: string;
  email: string | null;
  name: string | null;
  product: string;
  rating: number;
  comment: string;
  version: string;
  status: string;
  updatedAt: string;
  needsALook: boolean;
}

export const REVIEW_STATE: Record<string, [string, string]> = { pending: ["behind", "Waiting"], published: ["current", "Published"], hidden: ["unknown", "Hidden"] };
type To = "published" | "hidden" | "pending" | "delete";

export function useModerate() {
  const router = useRouter();
  const { toast } = useAdminFrame();
  const [busy, setBusy] = useState<To | "">("");
  const run = async (ids: string[], to: To, after?: () => void) => {
    if (!ids.length) return;
    if (to === "delete" && !confirm(`Delete ${ids.length === 1 ? "this review" : `${ids.length} reviews`}? This can't be undone.`)) return;
    setBusy(to);
    const r = await moderateReviews(ids, to);
    setBusy("");
    if (!r.ok) return toast(r.error, "error");
    const many = ids.length === 1 ? "Review" : `${ids.length} reviews`;
    toast(to === "delete" ? `${many} deleted` : to === "published" ? `${many} published` : to === "hidden" ? `${many} hidden` : `${many} back to waiting`);
    after?.();
    router.refresh();
  };
  return { busy, run };
}

export default function ReviewTable({ rows, appOf }: { rows: ReviewRow[]; appOf: Record<string, { name: string; release: string }> }) {
  const [sel, setSel] = useState<Set<string>>(new Set());
  const { busy, run } = useModerate();
  const all = rows.length > 0 && rows.every((r) => sel.has(r.id));
  const toggle = (id: string) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const ids = [...sel];
  const btn = "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 bg-slate-900/70 hover:bg-slate-900";
  const spin = (k: To, Icon: React.ElementType) => (busy === k ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden /> : <Icon className="w-3.5 h-3.5" aria-hidden />);
  return (
    <>
      {sel.size > 0 && (
        <div className="sticky top-20 z-10 flex flex-wrap items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600/20 border border-blue-500/40 backdrop-blur text-sm text-white">
          <span className="font-bold">{sel.size} ticked</span>
          <button onClick={() => run(ids, "published", () => setSel(new Set()))} disabled={!!busy} className={`${btn} text-emerald-300`}>
            {spin("published", Eye)} Publish
          </button>
          <button onClick={() => run(ids, "hidden", () => setSel(new Set()))} disabled={!!busy} className={`${btn} text-slate-200`}>
            {spin("hidden", EyeOff)} Hide
          </button>
          <button onClick={() => run(ids, "pending", () => setSel(new Set()))} disabled={!!busy} className={`${btn} text-slate-200`}>
            {spin("pending", RotateCcw)} Back to waiting
          </button>
          <button onClick={() => run(ids, "delete", () => setSel(new Set()))} disabled={!!busy} className={`${btn} !bg-rose-600 hover:!bg-rose-500 text-white`}>
            {spin("delete", Trash2)} Delete
          </button>
          <button onClick={() => setSel(new Set())} className="ml-auto text-xs font-semibold text-blue-100 hover:text-white cursor-pointer">
            Clear
          </button>
        </div>
      )}
      <ul className="divide-y divide-slate-800/60">
        <li className="px-4 py-2 flex items-center gap-3 bg-slate-800/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          <button onClick={() => setSel(all ? new Set() : new Set(rows.map((r) => r.id)))} aria-label="Tick everything shown" className="p-0.5 hover:text-white cursor-pointer">
            {all ? <CheckSquare className="w-4 h-4 text-blue-400" aria-hidden /> : <Square className="w-4 h-4" aria-hidden />}
          </button>
          Review
        </li>
        {rows.length === 0 && <li className="px-4 py-12 text-center text-sm text-slate-500">No review matches.</li>}
        {rows.map((r) => {
          const on = sel.has(r.id);
          const app = appOf[r.product];
          const [tone, word] = REVIEW_STATE[r.status] ?? ["unknown", r.status];
          return (
            <li key={r.id} className={`px-4 py-3 flex items-start gap-3 ${on ? "bg-blue-500/10" : "hover:bg-slate-800/30"}`}>
              <button onClick={() => toggle(r.id)} aria-pressed={on} aria-label="Tick this review" className="p-0.5 mt-0.5 text-slate-400 hover:text-white cursor-pointer">
                {on ? <CheckSquare className="w-4 h-4 text-blue-400" aria-hidden /> : <Square className="w-4 h-4" aria-hidden />}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Stars n={r.rating} />
                  <Link href={reviewPath(r.id)} className="text-sm font-bold text-white hover:text-blue-400">
                    {app?.name ?? r.product}
                  </Link>
                  {r.version && (
                    <Link href={app ? appPath(app.release, "versions") : "#"} className="font-mono text-[11px] text-slate-400 hover:underline">
                      v{r.version}
                    </Link>
                  )}
                  <StatusBadge status={tone} label={word} />
                  {r.needsALook && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                      <AlertTriangle className="w-3 h-3" aria-hidden /> needs a look
                    </span>
                  )}
                </div>
                {r.comment ? <p className="mt-1 text-[13px] text-slate-300 whitespace-pre-line break-words line-clamp-4">{r.comment}</p> : <p className="mt-1 text-xs text-slate-500">No comment</p>}
                <p className="mt-1 text-[11.5px] text-slate-500">
                  <PersonLink id={r.userId} className="font-semibold text-slate-300 hover:text-blue-400">
                    {r.name || r.email || "Someone"}
                  </PersonLink>{" "}
                  · {new Date(r.updatedAt).toLocaleDateString(undefined, { dateStyle: "medium" })}
                </p>
              </div>
              <span className="flex flex-col sm:flex-row gap-1 shrink-0">
                {r.status !== "published" && (
                  <button onClick={() => run([r.id], "published")} disabled={!!busy} className="p-2 rounded-lg text-emerald-300 hover:bg-emerald-500/10 cursor-pointer" title="Publish" aria-label="Publish">
                    <Eye className="w-4 h-4" aria-hidden />
                  </button>
                )}
                {r.status !== "hidden" && (
                  <button onClick={() => run([r.id], "hidden")} disabled={!!busy} className="p-2 rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer" title="Hide" aria-label="Hide">
                    <EyeOff className="w-4 h-4" aria-hidden />
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
