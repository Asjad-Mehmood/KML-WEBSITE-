"use client";

// One filter bar for the lists paged on the server: a search box and drop-downs, all kept in the
// address (?q=…&status=behind). A change goes back to page 1; Back undoes it.
import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";

export interface FilterSelect {
  key: string;
  label: string;
  /** [value, text]; the first is usually ["", "Any …"] */
  options: [string, string][];
}

const control = "px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-base sm:text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function FilterBar({ search, selects = [], total, noun = ["result", "results"] }: { search?: string; selects?: FilterSelect[]; total?: number; noun?: [string, string] }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [busy, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  const go = (changes: Record<string, string>) => {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    p.delete("page");
    const s = p.toString();
    start(() => router.replace(`${path}${s ? `?${s}` : ""}`, { scroll: false }));
  };
  useEffect(() => {
    if (q.trim() === (params.get("q") ?? "")) return;
    const t = setTimeout(() => go({ q: q.trim() }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const keys = [...(search ? ["q"] : []), ...selects.map((s) => s.key)];
  const filtered = keys.some((k) => params.get(k));

  return (
    <div className="flex flex-wrap items-center gap-2">
      {search && (
        <div className="relative flex-1 min-w-[200px] sm:flex-none sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={search} aria-label={search} className={`${control} w-full pl-9`} />
        </div>
      )}
      {selects.map((s) => (
        <select key={s.key} aria-label={s.label} value={params.get(s.key) ?? ""} onChange={(e) => go({ [s.key]: e.target.value })} className={control}>
          {s.options.map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      ))}
      {busy && <Loader2 className="w-4 h-4 animate-spin text-slate-400" aria-label="Loading" />}
      {filtered && (
        <button
          onClick={() => {
            setQ("");
            go(Object.fromEntries(keys.map((k) => [k, ""])));
          }}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden /> Clear filters
        </button>
      )}
      {total !== undefined && (
        <span className="ml-auto text-xs text-slate-400">
          {total.toLocaleString()} {filtered ? "matching" : ""} {total === 1 ? noun[0] : noun[1]}
        </span>
      )}
    </div>
  );
}
