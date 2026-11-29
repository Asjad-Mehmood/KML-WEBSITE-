"use client";

// Admin → People: search and filters. Every change goes into the address (and back to page 1),
// so a reload, Back or a shared link shows the same list.
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { isFiltered, peopleHref, type PeopleQuery } from "@/lib/admin/queries/peopleFilter";

type Raw = PeopleQuery["raw"];
const control = "px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-base sm:text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500";

const PRESETS: { label: string; set: Raw }[] = [
  { label: "Email not confirmed", set: { email: "waiting" } },
  { label: "Never downloaded", set: { downloaded: "no" } },
  { label: "Away 90+ days", set: { active: "-90" } },
  { label: "Joined this week", set: { joined: "7" } },
  { label: "Blocked", set: { kind: "blocked" } },
  { label: "Admins", set: { kind: "admin" } },
];

export default function PeopleFilters({ raw, apps, countries, total }: { raw: Raw; apps: { id: string; name: string }[]; countries: string[]; total: number }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [q, setQ] = useState(raw.q ?? "");
  const go = (next: Raw) => start(() => router.replace(peopleHref(next), { scroll: false }));
  const set = (k: keyof Raw, v: string) => go({ ...raw, [k]: v });

  // typing searches after a short pause
  useEffect(() => {
    if (q.trim() === (raw.q ?? "")) return;
    const t = setTimeout(() => go({ ...raw, q: q.trim() }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const select = (k: keyof Raw, label: string, options: [string, string][]) => (
    <select aria-label={label} value={raw[k] ?? ""} onChange={(e) => set(k, e.target.value)} className={control}>
      {options.map(([v, t]) => (
        <option key={v} value={v}>
          {t}
        </option>
      ))}
    </select>
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px] sm:flex-none sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email, organisation, place or IP" aria-label="Search accounts" className={`${control} w-full pl-9`} />
        </div>
        {select("email", "Email", [
          ["", "Any email"],
          ["confirmed", "Email confirmed"],
          ["waiting", "Not confirmed yet"],
          ["older", "Older accounts"],
        ])}
        {select("app", "Downloaded", [["", "Any program"], ...apps.map((a): [string, string] => [a.id, a.name])])}
        {select("active", "Signed in", [
          ["", "Signed in any time"],
          ["7", "In the last 7 days"],
          ["30", "In the last 30 days"],
          ["-90", "Not for 90+ days"],
          ["-180", "Not for 180+ days"],
        ])}
        {select("joined", "Joined", [
          ["", "Joined any time"],
          ["7", "Joined in 7 days"],
          ["30", "Joined in 30 days"],
          ["90", "Joined in 90 days"],
          ["365", "Joined this year"],
        ])}
        {countries.length > 0 && select("country", "Country", [["", "Every country"], ...countries.map((c): [string, string] => [c, c])])}
        {select("sort", "Sort", [
          ["", "Newest first"],
          ["oldest", "Oldest first"],
          ["active", "Last signed in"],
          ["inactive", "Longest away"],
          ["downloads", "Most downloads"],
          ["name", "Name A–Z"],
        ])}
        {busy && <Loader2 className="w-4 h-4 animate-spin text-slate-400" aria-label="Loading" />}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {PRESETS.map((p) => {
          const on = Object.entries(p.set).every(([k, v]) => raw[k as keyof Raw] === v);
          return (
            <button
              key={p.label}
              onClick={() => go(on ? { sort: raw.sort } : { sort: raw.sort, ...p.set })}
              aria-pressed={on}
              className={`px-2.5 py-1 rounded-full border text-[11.5px] font-semibold cursor-pointer ${on ? "bg-blue-600 border-blue-500 text-white" : "border-slate-700 text-slate-300 hover:border-slate-500"}`}
            >
              {p.label}
            </button>
          );
        })}
        {isFiltered(raw) && (
          <button
            onClick={() => {
              setQ("");
              go({ sort: raw.sort });
            }}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden /> Clear filters
          </button>
        )}
        <span className="ml-auto text-xs text-slate-400">
          {total.toLocaleString()} {isFiltered(raw) ? "matching" : ""} {total === 1 ? "account" : "accounts"}
        </span>
      </div>
    </div>
  );
}
