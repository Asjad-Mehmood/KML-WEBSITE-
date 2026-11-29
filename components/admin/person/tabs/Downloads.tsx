"use client";

// Admin → a person → Downloads: every installer, manual and sample they downloaded (app/admin/people/[id]/[[...tab]]/page.tsx).
import React, { useState } from "react";
import { Download } from "lucide-react";
import { derived } from "@/components/admin/person/derived";
import { APP_NAMES, ASSET_NAMES, Empty, Head, Seg, Table, browserOf, fmtDateTime, placeOf, td, th, type Person } from "@/components/admin/person/parts";

export default function PersonDownloads({ data }: { data: Person }) {
  const { downloads, dlApps } = derived(data);
  const [dlApp, setDlApp] = useState("all");
  const filteredDls = (dlApp === "all" ? downloads : downloads.filter((d) => (d.app ?? d.assetType) === dlApp));
  return (
    <div className="space-y-4">
      <Head title="Downloads" text="Every installer, manual and sample they downloaded, newest first.">
        {dlApps.length > 1 && (
          <Seg
            value={dlApp}
            onChange={setDlApp}
            options={[["all", `All ${downloads.length}`] as [string, string], ...dlApps.map(([a, c]) => [a, `${APP_NAMES[a] ?? a} ${c}`] as [string, string])]}
          />
        )}
      </Head>
      {filteredDls.length === 0 ? (
        <Empty icon={Download} title="No downloads yet" />
      ) : (
        <Table>
          <thead className="bg-slate-800/70 border-b border-slate-800">
            <tr>
              <th className={th}>When</th>
              <th className={th}>What</th>
              <th className={`${th} hidden md:table-cell`}>From</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {filteredDls.map((d) => {
              const pl = placeOf(d.location);
              return (
                <tr key={d.id} className="hover:bg-slate-800/30">
                  <td className={`${td} text-slate-400 whitespace-nowrap`}>{fmtDateTime(d.timestamp)}</td>
                  <td className={td}>
                    <span className="text-white font-semibold">{APP_NAMES[d.app ?? ""] ?? d.assetType}</span>
                    <span className="ml-1.5 px-1.5 py-0.5 rounded border border-slate-700 text-[10px] font-bold text-slate-300">{ASSET_NAMES[d.assetType] ?? d.assetType}</span>
                    {d.version && <span className="ml-1 px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-300 text-[10px] font-bold">v{d.version.replace(/^v/i, "")}</span>}
                    <span className="block text-[11px] text-slate-500 font-mono break-all">{d.fileName}</span>
                  </td>
                  <td className={`${td} text-slate-300 hidden md:table-cell`}>
                    <span className="whitespace-nowrap">
                      {pl.flag} {pl.text}
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      <span className="font-mono">{d.ipAddress || "—"}</span>
                      {d.userAgent ? ` · ${browserOf(d.userAgent)}` : ""}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}
