"use client";

// Admin → a person → Overview: the summary: the numbers (each opens its part), warnings, what they did lately, how they work and their programs (app/admin/people/[id]/[[...tab]]/page.tsx).
import React from "react";
import Link from "next/link";
import { Activity, Ban, Briefcase, Clock, Download, FolderArchive, Inbox, Mail, MapPinned, Monitor, Star, TrendingUp } from "lucide-react";
import AppVersions from "@/components/AppVersions";
import { personPath } from "@/lib/admin/routes";
import { derived, timelineOf, tabPath } from "@/components/admin/person/derived";
import { ago, bytes, card, fmtDate, fmtDateTime, type Person, type Tab } from "@/components/admin/person/parts";

export default function PersonOverview({ data }: { data: Person }) {
  const { counts, downloads, files, activities, pointsTotal, jobsTotal, dlApps, blocked, emailState } = derived(data);
  const timeline = timelineOf(data);
  const go = (t: string) => personPath(data.user.id, t);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(
          [
            [Download, "Downloads", counts?.downloads ?? downloads.length, `${dlApps.length} ${dlApps.length === 1 ? "program" : "programs"}`, "downloads", "text-blue-400"],
            [FolderArchive, "Files kept", counts?.files ?? files.length, bytes(files.reduce((s, f) => s + (f.fileSize || 0), 0)), "files", "text-cyan-400"],
            [MapPinned, "Points", pointsTotal, `${(data.stats?.totalPointsProcessed ?? 0).toLocaleString()} converted in all`, "points", "text-emerald-400"],
            [Briefcase, "Jobs & calculations", jobsTotal, `${data.jobs.length} Excel · ${data.traverseJobs} Traverse · ${data.slope.length} Slope`, "work", "text-violet-400"],
            [
              Activity,
              "Things done",
              counts?.activities ?? activities.length,
              `${activities.filter((a) => a.status === "error").length} ${activities.filter((a) => a.status === "error").length === 1 ? "problem" : "problems"} lately`,
              "activity",
              "text-indigo-400",
            ],
            [
              Monitor,
              "Toolkit PCs",
              data.toolkit.pcs.length,
              data.toolkit.pcs[0] ? `last seen ${ago(data.toolkit.pcs[0].lastSeen)}` : "doesn't use it",
              "toolkit",
              "text-teal-400",
            ],
            [
              Star,
              "Reviews",
              data.reviews.length,
              data.reviews.length ? `${(data.reviews.reduce((s, r) => s + r.rating, 0) / data.reviews.length).toFixed(1)}★ average` : "none written",
              "feedback",
              "text-amber-400",
            ],
            [
              Inbox,
              "Messages",
              data.messages.length,
              data.messages.filter((m) => m.status === "new").length ? `${data.messages.filter((m) => m.status === "new").length} new` : "via the contact form",
              "feedback",
              "text-fuchsia-400",
            ],
          ] as [React.ElementType, string, number, string, Tab, string][]
        ).map(([Icon, label, n, sub, t, tone]) => (
          <Link key={label} href={go(tabPath(t))} className={`${card} p-4 text-left hover:border-slate-600 block`}>
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <Icon className={`w-3.5 h-3.5 ${tone}`} /> {label}
            </span>
            <span className="block mt-1 text-2xl font-black text-white tabular-nums">{n.toLocaleString()}</span>
            <span className="block text-[11px] text-slate-500 truncate">{sub}</span>
          </Link>
        ))}
      </div>

      {(blocked || emailState === "waiting" || data.optedOut) && (
        <div className="space-y-2">
          {blocked && (
            <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
              <Ban className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                Blocked {data.control?.blockedAt ? `on ${fmtDate(data.control.blockedAt)}` : ""} {data.control?.blockedBy ? `by ${data.control.blockedBy}` : ""}
                {data.control?.reason ? `: “${data.control.reason}”` : ""}. They can&apos;t sign in.{" "}
                <Link href={go("account")} className="underline font-semibold">
                  Account controls
                </Link>
              </span>
            </div>
          )}
          {emailState === "waiting" && (
            <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-sm text-amber-200">
              <Mail className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                Hasn&apos;t confirmed the email address yet, so can&apos;t sign in.{" "}
                <Link href={go("account")} className="underline font-semibold">
                  Confirm or resend
                </Link>
              </span>
            </div>
          )}
          {data.optedOut && (
            <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-slate-800/60 border border-slate-700 text-sm text-slate-300">
              <Mail className="w-4 h-4 mt-0.5 shrink-0" /> Stopped release emails on {fmtDate(data.optedOut)}.
            </div>
          )}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-5">
        {/* lately */}
        <section className={`${card} p-5 lg:col-span-3`}>
          <h4 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-blue-400" /> Lately
          </h4>
          {timeline.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Nothing yet: no activity, downloads, reviews or messages.</p>
          ) : (
            <ol className="relative border-l border-slate-700/70 ml-1.5 space-y-3">
              {timeline.map((e, i) => (
                <li key={i} className="pl-4">
                  <span className="absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full bg-slate-600 ring-4 ring-slate-900" />
                  <Link href={go(tabPath(e.go))} className="block text-left w-full group">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">{e.kind}</span>
                      <span className={`text-[13px] font-semibold group-hover:underline ${e.tone}`}>{e.title}</span>
                      <span className="ml-auto text-[11px] text-slate-500 whitespace-nowrap" title={fmtDateTime(e.at)}>
                        {ago(e.at)}
                      </span>
                    </span>
                    {e.sub && <span className="block text-[11.5px] text-slate-400 truncate">{e.sub}</span>}
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="lg:col-span-2 space-y-5">
          {/* how they work */}
          <section className={`${card} p-5`}>
            <h4 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-emerald-400" /> How they work
            </h4>
            <dl className="text-xs divide-y divide-slate-800">
              <div className="py-2 flex justify-between gap-3">
                <dt className="text-slate-400">Grid used most</dt>
                <dd className="text-amber-300 font-semibold text-right truncate" title={data.stats?.topCrs || ""}>
                  {data.stats && (data.stats.totalConversions || data.stats.totalUploads || data.stats.totalExports) ? data.stats.topCrs || "—" : "—"}
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-3">
                <dt className="text-slate-400">Conversions</dt>
                <dd className="text-slate-200 font-semibold">{(data.stats?.totalConversions ?? 0).toLocaleString()}</dd>
              </div>
              <div className="py-2 flex justify-between gap-3">
                <dt className="text-slate-400">Files opened · saved</dt>
                <dd className="text-slate-200 font-semibold">
                  {(data.stats?.totalUploads ?? 0).toLocaleString()} · {(data.stats?.totalExports ?? 0).toLocaleString()}
                </dd>
              </div>
              {data.stats?.formatBreakdown && Object.keys(data.stats.formatBreakdown).length > 0 && (
                <div className="py-2">
                  <dt className="text-slate-400 mb-1.5">Saves as</dt>
                  <dd className="flex flex-wrap gap-1">
                    {Object.entries(data.stats.formatBreakdown)
                      .sort((a, b) => b[1] - a[1])
                      .map(([f, c]) => (
                        <span key={f} className="px-1.5 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-300 font-mono text-[10.5px]">
                          {f} {c}
                        </span>
                      ))}
                  </dd>
                </div>
              )}
            </dl>
          </section>
        </div>
      </div>

      {/* programs: full width, the cards need the room */}
      <section className={`${card} p-5`}>
        <h4 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
          <Download className="w-4 h-4 text-blue-400" /> Programs and versions
        </h4>
        {data.programs.length ? <AppVersions programs={data.programs} dark /> : <p className="text-xs text-slate-500">Hasn&apos;t downloaded or opened a program yet.</p>}
      </section>
    </div>
  );
}
