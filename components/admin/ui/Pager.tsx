// Page links under a list paged on the server ("Showing 51–100 of 812").
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pager({ page, size, total, href }: { page: number; size: number; total: number; href: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / size));
  const from = total ? (page - 1) * size + 1 : 0;
  const to = Math.min(total, page * size);
  const btn = "inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-800";
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-800 text-xs text-slate-400">
      <span>
        {total ? `Showing ${from.toLocaleString()}–${to.toLocaleString()} of ${total.toLocaleString()}` : "Nothing to show"}
      </span>
      {pages > 1 && (
        <span className="flex items-center gap-2">
          {page > 1 ? (
            <Link href={href(page - 1)} className={`${btn} hover:bg-slate-800 text-slate-200`} rel="prev">
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden /> Back
            </Link>
          ) : (
            <span className={`${btn} opacity-40`}>
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden /> Back
            </span>
          )}
          <span className="tabular-nums">
            Page {page} of {pages.toLocaleString()}
          </span>
          {page < pages ? (
            <Link href={href(page + 1)} className={`${btn} hover:bg-slate-800 text-slate-200`} rel="next">
              Next <ChevronRight className="w-3.5 h-3.5" aria-hidden />
            </Link>
          ) : (
            <span className={`${btn} opacity-40`}>
              Next <ChevronRight className="w-3.5 h-3.5" aria-hidden />
            </span>
          )}
        </span>
      )}
    </nav>
  );
}
