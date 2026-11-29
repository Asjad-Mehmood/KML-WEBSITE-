"use client";

// Admin → a person → Points: the converted points in the files they saved (app/admin/people/[id]/[[...tab]]/page.tsx).
import React, { useState } from "react";
import { MapPinned } from "lucide-react";
import { derived } from "@/components/admin/person/derived";
import { Empty, Head, SearchBox, Table, fmtDateTime, td, th, type Person } from "@/components/admin/person/parts";

export default function PersonPoints({ data }: { data: Person }) {
  const { points, pointsTotal } = derived(data);
  const [pointQ, setPointQ] = useState("");
  const filteredPoints = (() => {
    const q = pointQ.trim().toLowerCase();
    return q ? points.filter((p) => [p.station, p.featureCode, p.fileName, p.coordSystem].some((x) => x?.toLowerCase().includes(q))) : points;
  })();
  return (
    <div className="space-y-4">
      <Head
        title="Converted points"
        text={`In the files they saved, newest first${points.length < pointsTotal ? `: ${points.length.toLocaleString()} of ${pointsTotal.toLocaleString()} shown; Admin → Points has them all` : ""}.`}
      >
        <SearchBox value={pointQ} onChange={setPointQ} placeholder="Station, code, file or grid" />
      </Head>
      {filteredPoints.length === 0 ? (
        <Empty icon={MapPinned} title={points.length ? "No point matches" : "No converted points yet"} />
      ) : (
        <Table>
          <thead className="bg-slate-800/70 border-b border-slate-800 whitespace-nowrap">
            <tr>
              <th className={`${th} hidden md:table-cell`}>Saved</th>
              <th className={th}>File</th>
              <th className={th}>Station</th>
              <th className={`${th} hidden sm:table-cell`}>Code</th>
              <th className={`${th} hidden lg:table-cell`}>Grid</th>
              <th className={`${th} text-right`}>Easting</th>
              <th className={`${th} text-right`}>Northing</th>
              <th className={`${th} text-right hidden lg:table-cell`}>Elevation</th>
              <th className={`${th} text-right hidden sm:table-cell`}>Lat, lon</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50 font-mono whitespace-nowrap">
            {filteredPoints.slice(0, 1000).map((p) => {
              const noGrid = !p.easting && !p.northing;
              return (
                <tr key={p.id} className="hover:bg-slate-800/30">
                  <td className={`${td} text-slate-400 font-sans hidden md:table-cell`}>{fmtDateTime(p.timestamp)}</td>
                  <td className={td}>
                    <span className="block max-w-[150px] truncate text-slate-300" title={p.fileName || ""}>
                      {p.fileName || "—"}
                    </span>
                  </td>
                  <td className={`${td} font-bold text-white`}>{p.station}</td>
                  <td className={`${td} text-slate-300 hidden sm:table-cell`}>{p.featureCode || "—"}</td>
                  <td className={`${td} font-sans hidden lg:table-cell`}>
                    <span className="block max-w-[180px] truncate text-blue-300" title={p.coordSystem}>
                      {p.coordSystem}
                    </span>
                  </td>
                  <td className={`${td} text-right text-slate-300`}>{noGrid ? "—" : p.easting.toFixed(3)}</td>
                  <td className={`${td} text-right text-slate-300`}>{noGrid ? "—" : p.northing.toFixed(3)}</td>
                  <td className={`${td} text-right text-slate-300 hidden lg:table-cell`}>{p.elevation == null ? "—" : p.elevation.toFixed(3)}</td>
                  <td className={`${td} text-right text-emerald-300 hidden sm:table-cell`}>
                    {Number(p.lat).toFixed(6)}, {Number(p.lon).toFixed(6)}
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
