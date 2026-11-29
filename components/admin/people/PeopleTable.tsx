"use client";

// Admin → People: one page of the list (read on the server). A name opens the quick view (Ctrl-click:
// the full page); tick rows to block, unblock, sign out everywhere, export or delete them at once.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckSquare, FileSpreadsheet, Loader2, LogOut, ShieldCheck, Square, Trash2, Unlock } from "lucide-react";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { adminFetch } from "@/components/admin/adminFetch";
import { PersonLink } from "@/components/admin/ui/EntityLink";
import { ago, placeOf } from "@/components/admin/person/parts";
import { deletePerson } from "@/lib/admin/actions/people";
import { STAFF_EMAILS } from "@/lib/admin/staffAccounts";

export interface PersonRow {
  id: string;
  name: string;
  email: string;
  organization: string | null;
  role: string | null;
  hasFullAccess: boolean;
  ipAddress: string | null;
  location: string | null;
  createdAt: string;
  lastLoginAt: string;
  downloads: number;
  lastDownload: string | null;
  apps: string[];
  emailState: string;
  blocked: boolean;
}

const APPS: Record<string, { short: string; tone: string }> = {
  "excel-to-kml": { short: "Excel to KML", tone: "bg-blue-500/10 text-blue-300 border-blue-500/25" },
  traverse: { short: "Traverse", tone: "bg-violet-500/10 text-violet-300 border-violet-500/25" },
  slope: { short: "Slope", tone: "bg-amber-500/10 text-amber-300 border-amber-500/25" },
  "auto-draft": { short: "Auto Drafting", tone: "bg-orange-500/10 text-orange-300 border-orange-500/25" },
  roadpro: { short: "RoadPro", tone: "bg-rose-500/10 text-rose-300 border-rose-500/25" },
  "folder-manager": { short: "Folders", tone: "bg-cyan-500/10 text-cyan-300 border-cyan-500/25" },
  toolkit: { short: "Toolkit", tone: "bg-emerald-500/10 text-emerald-300 border-emerald-500/25" },
};
const btn = "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed bg-slate-900/70 hover:bg-slate-900";
const csv = (rows: string[][]) => "﻿" + rows.map((l) => l.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",")).join("\r\n");

export default function PeopleTable({ rows, me, filtered }: { rows: PersonRow[]; me: string; filtered: boolean }) {
  const router = useRouter();
  const { toast } = useAdminFrame();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const picked = useMemo(() => rows.filter((r) => selected.has(r.id)), [rows, selected]);
  const allShown = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const mine = (r: PersonRow) => r.id === me || (STAFF_EMAILS as readonly string[]).includes(r.email.toLowerCase());
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const done = () => {
    setBusy(null);
    setSelected(new Set());
    router.refresh();
  };

  // block, unblock or sign out every ticked account (not your own), through its controls
  const control = async (action: "block" | "unblock" | "signout") => {
    const list = picked.filter((r) => !mine(r) && (action !== "block" || !r.blocked) && (action !== "unblock" || r.blocked));
    if (!list.length) return toast("Nothing to change in the ticked accounts", "error");
    const n = `${list.length} ${list.length === 1 ? "account" : "accounts"}`;
    const reason = action === "block" ? prompt(`Block ${n}? They can't sign in until unblocked. Reason (kept in the Admin log):`, "") : "";
    if (reason === null) return;
    if (action !== "block" && !confirm(`${action === "unblock" ? "Unblock" : "Sign out everywhere"} ${n}?`)) return;
    setBusy(action);
    let ok = 0;
    for (const r of list) {
      const res = await adminFetch(`/api/admin/users/${r.id}/control`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, reason }) }).catch(() => null);
      if (res?.ok) ok++;
    }
    toast(`${action === "block" ? "Blocked" : action === "unblock" ? "Unblocked" : "Signed out"} ${ok} of ${list.length}`, ok === list.length ? "success" : "error");
    done();
  };
  const remove = async () => {
    const list = picked.filter((r) => !mine(r));
    if (!list.length) return toast("Your own account can't be deleted from here", "error");
    const who = list.length === 1 ? `${list[0].name} (${list[0].email})` : `${list.length} accounts`;
    if (prompt(`Delete ${who}? Their files, jobs and calculations go too. This can't be undone.\n\nType DELETE to go on.`)?.trim().toUpperCase() !== "DELETE") return;
    setBusy("delete");
    let ok = 0;
    for (const r of list) if ((await deletePerson(r.id)).ok) ok++;
    toast(`Deleted ${ok} of ${list.length}`, ok === list.length ? "success" : "error");
    done();
  };
  const exportTicked = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([csv([["Name", "Email", "Organization", "Downloads", "Joined"], ...picked.map((r) => [r.name, r.email, r.organization ?? "", String(r.downloads), r.createdAt])])], { type: "text/csv" })
    );
    a.download = "people-ticked.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const spin = (k: string, Icon: React.ElementType) => (busy === k ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden /> : <Icon className="w-3.5 h-3.5" aria-hidden />);

  return (
    <>
      {selected.size > 0 && (
        <div className="sticky top-20 z-10 flex flex-wrap items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600/20 border border-blue-500/40 backdrop-blur text-sm text-white">
          <span className="font-bold">{selected.size} ticked</span>
          <button onClick={() => control("block")} disabled={busy !== null} className={`${btn} text-red-300`}>
            {spin("block", Ban)} Block
          </button>
          <button onClick={() => control("unblock")} disabled={busy !== null} className={`${btn} text-emerald-300`}>
            {spin("unblock", Unlock)} Unblock
          </button>
          <button onClick={() => control("signout")} disabled={busy !== null} className={`${btn} text-slate-200`}>
            {spin("signout", LogOut)} Sign out everywhere
          </button>
          <button onClick={exportTicked} className={`${btn} text-slate-200`}>
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden /> Export ticked
          </button>
          <button onClick={remove} disabled={busy !== null} className={`${btn} !bg-rose-600 hover:!bg-rose-500 text-white`}>
            {spin("delete", Trash2)} Delete
          </button>
          <button onClick={() => setSelected(new Set())} className="ml-auto text-xs font-semibold text-blue-100 hover:text-white cursor-pointer">
            Clear
          </button>
        </div>
      )}
      <div className="relative overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-800/60 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            <tr>
              <th className="pl-4 pr-1 py-3 w-8">
                <button onClick={() => setSelected(allShown ? new Set() : new Set(rows.map((r) => r.id)))} aria-label="Tick everything shown" className="p-0.5 hover:text-white cursor-pointer">
                  {allShown ? <CheckSquare className="w-4 h-4 text-blue-400" aria-hidden /> : <Square className="w-4 h-4" aria-hidden />}
                </button>
              </th>
              <th className="px-3 py-3">Person</th>
              <th className="px-3 py-3 hidden lg:table-cell">Organisation</th>
              <th className="px-3 py-3 hidden md:table-cell">Programs</th>
              <th className="px-3 py-3 text-right">Downloads</th>
              <th className="px-3 py-3 hidden sm:table-cell">Joined</th>
              <th className="px-3 py-3 hidden md:table-cell">Last signed in</th>
              <th className="px-3 py-3 hidden xl:table-cell">From</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-slate-500">
                  {filtered ? "No account matches." : "No accounts yet."}
                </td>
              </tr>
            )}
            {rows.map((u) => {
              const loc = u.location ? placeOf(u.location) : { text: "Not known", flag: "" };
              const on = selected.has(u.id);
              return (
                <tr key={u.id} className={on ? "bg-blue-500/10" : "hover:bg-slate-800/30"}>
                  <td className="pl-4 pr-1 py-3 align-top sm:align-middle">
                    <button onClick={() => toggle(u.id)} aria-pressed={on} aria-label={`Tick ${u.name}`} className="p-0.5 text-slate-400 hover:text-white cursor-pointer">
                      {on ? <CheckSquare className="w-4 h-4 text-blue-400" aria-hidden /> : <Square className="w-4 h-4" aria-hidden />}
                    </button>
                  </td>
                  <td className="px-3 py-3">
                    <PersonLink id={u.id} className="flex items-center gap-3 min-w-[200px] group">
                      <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-xs text-white shrink-0" aria-hidden>
                        {(u.name || u.email).charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0">
                        <span className="font-bold text-white group-hover:text-blue-400 flex flex-wrap items-center gap-1.5">
                          {u.name}
                          {u.role === "ADMIN" && <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-rose-500/20 text-rose-300 border border-rose-500/30">Admin</span>}
                          {u.blocked && <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-red-500/20 text-red-300 border border-red-500/40">Blocked</span>}
                          {u.hasFullAccess && u.role !== "ADMIN" && <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" aria-label="Full access" />}
                        </span>
                        <span className="block text-xs text-slate-400 truncate max-w-[240px]">{u.email}</span>
                        {u.emailState === "confirmed" && <span className="block text-[10px] font-bold text-emerald-400">✓ Email confirmed</span>}
                        {u.emailState === "waiting" && <span className="block text-[10px] font-bold text-amber-400">Not confirmed yet</span>}
                        <span className="md:hidden block text-[11px] text-slate-500" suppressHydrationWarning>
                          {u.downloads} downloads · signed in {ago(u.lastLoginAt)}
                        </span>
                      </span>
                    </PersonLink>
                  </td>
                  <td className="px-3 py-3 text-xs hidden lg:table-cell">
                    <div className="text-slate-200 max-w-[180px] truncate" title={u.organization || ""}>
                      {u.organization || "—"}
                    </div>
                    <div className="text-slate-500 max-w-[180px] truncate">{u.role}</div>
                  </td>
                  <td className="px-3 py-3 hidden md:table-cell">
                    <div className="flex flex-wrap gap-1 max-w-[220px]">
                      {u.apps.length ? (
                        u.apps.map((a) => (
                          <span key={a} className={`px-1.5 py-0.5 rounded border text-[10px] font-bold whitespace-nowrap ${APPS[a]?.tone ?? "border-slate-700 text-slate-300"}`}>
                            {APPS[a]?.short ?? a}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <PersonLink id={u.id} className="font-bold text-blue-400 tabular-nums hover:underline">
                      {u.downloads}
                    </PersonLink>
                    {u.lastDownload && (
                      <span className="block text-[10.5px] text-slate-500 whitespace-nowrap" suppressHydrationWarning>
                        {ago(u.lastDownload)}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-400 whitespace-nowrap hidden sm:table-cell" suppressHydrationWarning>
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-400 whitespace-nowrap hidden md:table-cell" suppressHydrationWarning>
                    {ago(u.lastLoginAt)}
                  </td>
                  <td className="px-3 py-3 hidden xl:table-cell">
                    <div className="flex items-center gap-1.5 text-xs text-slate-200 whitespace-nowrap">
                      <span>{loc.flag}</span>
                      <span className="truncate max-w-[150px]">{loc.text}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">{u.ipAddress || "—"}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
