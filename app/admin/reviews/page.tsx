import type { Metadata } from "next";
import Link from "next/link";
import FilterBar from "@/components/admin/ui/FilterBar";
import Pager from "@/components/admin/ui/Pager";
import ReviewTable, { type ReviewRow } from "@/components/admin/reviews/ReviewTable";
import ReviewTools from "@/components/admin/reviews/ReviewTools";
import { one, withParams } from "@/components/admin/apps/meta";
import { REVIEW_APPS } from "@/components/admin/menus";
import { PAGE, reviewList } from "@/lib/admin/queries/releases";
import { requireAdmin } from "@/lib/admin/session";

// Admin → Reviews: what people said about each program (?app= for one), to publish on its page or
// hide. Filters in the address; tick many to act on them together; each review has its own page.
export const metadata: Metadata = { title: "Reviews · Admin" };

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const app = one(sp, "app");
  const status = one(sp, "status");
  const r = await reviewList({ app, status, stars: Number(one(sp, "stars")) || undefined, q: one(sp, "q"), sort: one(sp, "sort") || undefined, withComment: one(sp, "comment") === "yes", page: Number(one(sp, "page")) || 1 });
  const waiting = r.programs.filter((p) => !app || p.id === app).reduce((n, p) => n + p.pending, 0);
  const appOf = Object.fromEntries(REVIEW_APPS.map((a) => [a.id, { name: a.name, release: a.release }]));
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2">
        {r.programs.map((p) => {
          const on = app === p.id;
          return (
            <Link
              key={p.id}
              href={withParams("/admin/reviews", sp, { app: on ? "" : p.id, page: undefined })}
              aria-current={on ? "true" : undefined}
              className={`block rounded-2xl border p-3 hover:border-slate-600 ${on ? "border-blue-500/60 bg-blue-500/10" : "border-slate-800 bg-slate-900/60"}`}
            >
              <span className="block text-[11px] font-bold text-slate-400 truncate">{p.name}</span>
              <span className="block text-lg font-extrabold text-white tabular-nums">{p.count ? `${p.average}★` : "—"}</span>
              <span className="block text-[11px] text-slate-500">
                {p.count} {p.count === 1 ? "review" : "reviews"}
                {p.pending ? <span className="text-amber-300"> · {p.pending} waiting</span> : null}
              </span>
            </Link>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="State" className="flex flex-wrap gap-1.5">
          {[
            ["", "All"],
            ["pending", `Waiting${waiting ? ` (${waiting})` : ""}`],
            ["published", "Published"],
            ["hidden", "Hidden"],
          ].map(([v, t]) => (
            <Link
              key={v}
              href={withParams("/admin/reviews", sp, { status: v, page: undefined })}
              aria-current={status === v ? "page" : undefined}
              className={`px-3 py-1 rounded-full border text-xs font-semibold ${status === v ? "bg-blue-600 border-blue-500 text-white" : "border-slate-700 text-slate-300 hover:border-slate-500"}`}
            >
              {t}
            </Link>
          ))}
        </nav>
        <ReviewTools app={app} waiting={waiting} />
      </div>
      <FilterBar
        search="Comment, person or version"
        total={r.total}
        noun={["review", "reviews"]}
        selects={[
          { key: "stars", label: "Stars", options: [["", "Any stars"], ["5", "5 stars"], ["4", "4 stars"], ["3", "3 stars"], ["2", "2 stars"], ["1", "1 star"]] },
          { key: "comment", label: "Comment", options: [["", "With or without a comment"], ["yes", "With a comment"]] },
          { key: "sort", label: "Sort", options: [["", "Newest first"], ["oldest", "Oldest first"], ["lowest", "Lowest stars first"], ["highest", "Highest stars first"]] },
        ]}
      />
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <ReviewTable key={JSON.stringify(sp)} rows={r.rows as ReviewRow[]} appOf={appOf} />
        <Pager page={r.page} size={PAGE} total={r.total} href={(n) => withParams("/admin/reviews", sp, { page: n })} />
      </div>
    </div>
  );
}
