"use client";

// Admin → a person → Devices: the PCs where they use the Survey Toolkit, and what it did lately (app/admin/people/[id]/[[...tab]]/page.tsx).
import { Monitor } from "lucide-react";
import { APP_NAMES, Empty, Head, Table, ago, card, fmtDate, fmtDateTime, td, th, type Person } from "@/components/admin/person/parts";
import Link from "next/link";
import { pcPath } from "@/lib/admin/routes";

export default function PersonDevices({ data }: { data: Person }) {
  return (
    <div className="space-y-5">
      <Head title="Survey Toolkit" text="Each PC where they use the Toolkit, the programs on it, and what it did lately." />
      {data.toolkit.pcs.length === 0 ? (
        <Empty icon={Monitor} title="No PC with the Survey Toolkit" text="When they sign in to the Toolkit on a PC, it reports its version and the programs on it here." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {data.toolkit.pcs.map((pc) => (
            <div key={pc.id} className={`${card} p-4`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={pcPath(pc.id)} className="block text-sm font-bold text-white truncate hover:text-blue-400">
                    {pc.name || "A PC"}
                  </Link>
                  <p className="text-[11px] text-slate-400">{pc.windows || "Windows"}</p>
                </div>
                <span className="px-2 py-0.5 rounded bg-teal-500/10 border border-teal-500/25 text-teal-300 text-[10.5px] font-bold whitespace-nowrap">
                  Toolkit {pc.toolkitVersion || "?"}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {Object.entries(pc.tools).filter(([, v]) => v).length === 0 ? (
                  <span className="text-[11px] text-slate-500">No programs installed through it</span>
                ) : (
                  Object.entries(pc.tools)
                    .filter(([, v]) => v)
                    .map(([t, v]) => (
                      <span key={t} className="px-1.5 py-0.5 rounded border border-slate-700 text-[10.5px] text-slate-300">
                        {APP_NAMES[t] ?? t} <span className="font-mono text-slate-400">{v}</span>
                      </span>
                    ))
                )}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Last seen {ago(pc.lastSeen)} · first {fmtDate(pc.firstSeen)}
              </p>
            </div>
          ))}
        </div>
      )}
      {data.toolkit.events.length > 0 && (
        <Table>
          <thead className="bg-slate-800/70 border-b border-slate-800">
            <tr>
              <th className={th}>When</th>
              <th className={th}>What</th>
              <th className={`${th} hidden sm:table-cell`}>Version</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {data.toolkit.events.map((e, i) => (
              <tr key={i} className={e.action === "failed" ? "bg-rose-500/5" : ""}>
                <td className={`${td} text-slate-400 whitespace-nowrap`}>{fmtDateTime(e.createdAt)}</td>
                <td className={td}>
                  <span className={`font-semibold capitalize ${e.action === "failed" ? "text-rose-300" : "text-white"}`}>{e.action}</span> {APP_NAMES[e.tool] ?? e.tool}
                  {e.message && <span className="block text-[11px] text-slate-400 break-words">{e.message}</span>}
                </td>
                <td className={`${td} font-mono text-slate-300 hidden sm:table-cell`}>
                  {e.fromVersion && e.toVersion && e.fromVersion !== e.toVersion ? `${e.fromVersion} → ${e.toVersion}` : e.toVersion || e.fromVersion || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
