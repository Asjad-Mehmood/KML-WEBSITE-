"use client";

// Admin → a person in a side panel over the list you came from (components/admin/AdminFrame.tsx).
// The address is the person's while it is open: Back or Esc closes it, a reload or a new tab
// opens their full page, and each of their parts opens that page.
import { useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, Loader2, X } from "lucide-react";
import { adminFetch } from "@/components/admin/adminFetch";
import PersonHeader from "@/components/admin/person/PersonHeader";
import PersonNav from "@/components/admin/person/PersonNav";
import PersonOverview from "@/components/admin/person/tabs/Overview";
import type { Person } from "@/components/admin/person/parts";
import { personPath } from "@/lib/admin/routes";

export default function PersonPeek({ userId, onClose }: { userId: string; onClose: () => void }) {
  const [data, setData] = useState<Person | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    adminFetch(`/api/admin/users/${encodeURIComponent(userId)}`, { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.success) throw new Error(j.error || (r.status === 404 ? "This account doesn't exist any more." : `The server answered ${r.status}.`));
        if (live) setData(j as Person);
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : "Couldn't load this account."));
    return () => {
      live = false;
    };
  }, [userId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={data ? `${data.user.name}, quick view` : "Account, quick view"}>
      <button className="absolute inset-0 bg-slate-950/70 backdrop-blur-[2px] cursor-default" aria-label="Close" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 w-full sm:w-[min(920px,92vw)] bg-[var(--adm-bg)] border-l border-[var(--adm-line)] shadow-2xl flex flex-col">
        <div className="flex items-center gap-2 px-4 sm:px-6 h-14 border-b border-[var(--adm-line)] shrink-0">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex-1">Quick view</span>
          {/* the address is already theirs: a full load draws their page */}
          <a href={personPath(userId)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white">
            <ExternalLink className="w-3.5 h-3.5" aria-hidden /> Full page
          </a>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer" title="Close (Esc)" aria-label="Close">
            <X className="w-5 h-5" aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {data ? (
            <>
              <PersonHeader data={data} back={false} />
              <PersonNav data={data} />
              <PersonOverview data={data} />
            </>
          ) : error ? (
            <p className="py-16 text-center text-sm text-slate-300">
              <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto mb-2" aria-hidden />
              {error}
            </p>
          ) : (
            <p className="py-16 flex items-center justify-center gap-2 text-sm text-slate-400" aria-busy="true">
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden /> Loading…
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
