"use client";

// Admin → a person: who they are, at the top of each of their pages and of the quick view.
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, Clock, Download, LogIn, Mail, MapPin, ShieldCheck, User } from "lucide-react";
import CopyButton from "@/components/admin/ui/CopyButton";
import { derived } from "@/components/admin/person/derived";
import { ago, fmtDate, fmtDateTime, placeOf, type Person } from "@/components/admin/person/parts";

const badge = "px-2 py-0.5 rounded-md text-[10px] font-black uppercase border";

export default function PersonHeader({ data, back = true, actions }: { data: Person; back?: boolean; actions?: React.ReactNode }) {
  const u = data.user;
  const { blocked, emailState, lastActivity, lastDownload } = derived(data);
  const place = placeOf(u.location);
  const facts: [React.ElementType, string, string, string][] = [
    [Calendar, "Joined", fmtDate(u.createdAt), ago(u.createdAt)],
    [LogIn, "Last signed in", ago(u.lastLoginAt), fmtDateTime(u.lastLoginAt)],
    [Clock, "Last active", ago(lastActivity), fmtDateTime(lastActivity)],
    [Download, "Last download", ago(lastDownload), fmtDateTime(lastDownload)],
    [MapPin, "From", `${place.flag} ${place.text}`, u.ipAddress || ""],
    [ShieldCheck, "Signed in on", data.sessions == null ? "—" : `${data.sessions} ${data.sessions === 1 ? "device" : "devices"}`, "sessions open now"],
  ];
  return (
    <header className="space-y-3">
      {back && (
        <Link href="/admin/people" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white">
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden /> People
        </Link>
      )}
      <div className="flex items-start gap-3 sm:gap-4">
        <div
          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center font-black text-xl text-white shrink-0 ${
            blocked ? "bg-gradient-to-tr from-rose-700 to-rose-500" : "bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500"
          }`}
          aria-hidden
        >
          {(u.name || u.email || "").charAt(0).toUpperCase() || <User className="w-6 h-6" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="text-lg sm:text-2xl font-black text-white tracking-tight truncate max-w-full">{u.name}</h2>
            {u.role === "ADMIN" && <span className={`${badge} bg-rose-500/20 text-rose-300 border-rose-500/30`}>Admin</span>}
            {blocked && <span className={`${badge} bg-red-500/20 text-red-300 border-red-500/40`}>Blocked</span>}
            {u.hasFullAccess && u.role !== "ADMIN" && <span className={`${badge} bg-emerald-500/15 text-emerald-300 border-emerald-500/30`}>Full access</span>}
            {emailState === "confirmed" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                <CheckCircle2 className="w-3 h-3" aria-hidden /> Email confirmed
              </span>
            )}
            {emailState === "waiting" && <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30">Email not confirmed</span>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1 min-w-0">
              <span className="text-slate-200 font-medium break-all">{u.email}</span>
              <CopyButton text={u.email} label="Copy the email address" />
            </span>
            <span>
              {u.organization || "Independent Surveyor"}
              {u.role && u.role !== "ADMIN" ? ` · ${u.role}` : ""}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {actions}
          <a href={`mailto:${u.email}`} className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200" title="Write to them">
            <Mail className="w-4 h-4" aria-hidden /> Email
          </a>
          <CopyButton label="Copy the link to this page" link className="p-2" />
        </div>
      </div>
      <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-2 text-xs">
        {facts.map(([Icon, label, value, hint]) => (
          <div key={label} className="min-w-0" title={hint}>
            <dt className="flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              <Icon className="w-3 h-3" aria-hidden /> {label}
            </dt>
            <dd className="text-slate-200 font-semibold truncate" suppressHydrationWarning>
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
