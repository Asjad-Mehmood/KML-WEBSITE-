"use client";

// Admin → a person → Activity: everything they did in the apps and on the site (app/admin/people/[id]/[[...tab]]/page.tsx).
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, AlertTriangle, Trash2 } from "lucide-react";
import { actionLabel, adminActionTag } from "@/lib/admin/activityKinds";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { clearPersonActivity } from "@/lib/admin/actions/people";
import { derived } from "@/components/admin/person/derived";
import { Empty, Head, SearchBox, Seg, Table, browserOf, fmtDateTime, td, th, type Person } from "@/components/admin/person/parts";

export default function PersonActivity({ data }: { data: Person }) {
  const router = useRouter();
  const { toast } = useAdminFrame();
  const { counts, activities } = derived(data);
  const [actQ, setActQ] = useState("");
  const [actKind, setActKind] = useState<"all" | "errors" | "account">("all");
  const filteredActs = (() => {
    const q = actQ.trim().toLowerCase();
    return activities.filter(
      (a) =>
        (actKind === "all" || (actKind === "errors" ? a.status === "error" || a.status === "warning" : /settings|login|password|account|email/.test(a.action))) &&
        (!q || [a.title, a.fileName, a.crs, a.details, a.action, a.ipAddress].some((x) => x?.toLowerCase().includes(q))),
    );
  })();
  const clearActivity = async () => {
    if (!confirm(`Delete every activity line of ${data.user.name}? Their files, downloads and jobs stay. This can't be undone.`)) return;
    const r = await clearPersonActivity(data.user.id);
    if (r.ok) {
      toast("Activity cleared");
      router.refresh();
    } else toast(r.error, "error");
  };
  return (
    <div className="space-y-4">
      <Head
        title="Activity"
        text={`Everything they did in the apps and on the site${(counts?.activities ?? 0) > activities.length ? `: the newest ${activities.length} of ${counts?.activities.toLocaleString()}` : ""}.`}
      >
        <Seg
          value={actKind}
          onChange={setActKind}
          options={[
            ["all", "All"],
            ["errors", "Problems"],
            ["account", "Account"],
          ]}
        />
        <SearchBox value={actQ} onChange={setActQ} placeholder="Search activity" />
        {activities.length > 0 && (
          <button
            onClick={clearActivity}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600/15 text-rose-300 hover:bg-rose-600/25 text-xs font-bold border border-rose-500/30 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear…
          </button>
        )}
      </Head>
      {filteredActs.length === 0 ? (
        <Empty icon={Activity} title={activities.length ? "Nothing matches" : "No activity yet"} text="Conversions, files, sign-ins and changes to the account show here." />
      ) : (
        <Table>
          <thead className="bg-slate-800/70 border-b border-slate-800">
            <tr>
              <th className={th}>When</th>
              <th className={th}>What</th>
              <th className={`${th} hidden md:table-cell`}>Points · grid</th>
              <th className={`${th} hidden lg:table-cell`}>From</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {filteredActs.map((a) => (
              <tr key={a.id} className={a.status === "error" ? "bg-rose-500/5" : "hover:bg-slate-800/30"}>
                <td className={`${td} text-slate-400 whitespace-nowrap align-top`}>{fmtDateTime(a.timestamp)}</td>
                <td className={`${td} align-top`}>
                  <span className={`mr-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border whitespace-nowrap ${adminActionTag(a.action)}`}>
                    {actionLabel(a.action)}
                  </span>
                  {a.status === "error" && <AlertTriangle className="inline w-3.5 h-3.5 text-rose-400 mr-1" />}
                  <span className="text-white font-semibold">{a.title}</span>
                  {a.fileName && (
                    <span className="block text-[11px] text-slate-400 font-mono break-all">
                      {a.fileName}
                      {a.fileSize ? ` (${a.fileSize})` : ""}
                    </span>
                  )}
                  {a.details && <span className="block mt-0.5 text-[11px] text-slate-400 whitespace-pre-line break-words max-w-[520px]">{a.details}</span>}
                </td>
                <td className={`${td} align-top hidden md:table-cell`}>
                  {a.pointsCount != null ? <span className="font-mono text-cyan-300">{a.pointsCount.toLocaleString()} pts</span> : <span className="text-slate-500">—</span>}
                  {a.exportFormat && <span className="ml-1 px-1 rounded bg-emerald-500/10 text-emerald-300 text-[10px] font-bold uppercase">{a.exportFormat}</span>}
                  {a.crs && (
                    <span className="block max-w-[200px] truncate text-[11px] text-amber-300" title={a.crs}>
                      {a.crs}
                    </span>
                  )}
                </td>
                <td className={`${td} align-top text-slate-400 hidden lg:table-cell`}>
                  <span className="font-mono text-[11px]">{a.ipAddress || "—"}</span>
                  {a.userAgent && <span className="block text-[11px] text-slate-500">{browserOf(a.userAgent)}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
