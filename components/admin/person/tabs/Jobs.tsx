"use client";

// Admin → a person → Jobs: their Excel to KML jobs, Slope Calculator calculations and Traverse & Level jobs (app/admin/people/[id]/[[...tab]]/page.tsx).
import { useRouter } from "next/navigation";
import { Briefcase, Download, Trash2, TrendingUp } from "lucide-react";
import { TraverseUserJobs } from "@/components/admin/AdminTraverse";
import { adminFetch } from "@/components/admin/adminFetch";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { deletePersonSlope } from "@/lib/admin/actions/people";
import { Empty, Head, Table, ago, bytes, card, fmtDateTime, td, th, type Person } from "@/components/admin/person/parts";

export default function PersonJobs({ data }: { data: Person }) {
  const router = useRouter();
  const { toast: onToast } = useAdminFrame();
  const u = data.user;
  const reload = () => router.refresh();
  const deleteSlope = async (id: string, name: string) => {
    if (!confirm(`Delete the calculation "${name}"? This can't be undone.`)) return;
    const r = await deletePersonSlope(u.id, id, name);
    if (r.ok) {
      onToast(`Deleted ${name}`);
      reload();
    } else onToast(r.error, "error");
  };
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <Head title={`Excel to KML jobs (${data.jobs.length})`} text="Kept from the app with Keep as a job. Download one to open it with Import a job file." />
        {data.jobs.length === 0 ? (
          <Empty icon={Briefcase} title="No Excel to KML jobs" />
        ) : (
          <Table>
            <thead className="bg-slate-800/70 border-b border-slate-800">
              <tr>
                <th className={th}>Job</th>
                <th className={`${th} text-right`}>Points</th>
                <th className={`${th} text-right hidden sm:table-cell`}>Photos</th>
                <th className={`${th} hidden md:table-cell`}>Grid</th>
                <th className={`${th} hidden sm:table-cell`}>Changed</th>
                <th className={th}>
                  <span className="sr-only">Download</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {data.jobs.map((j) => (
                <tr key={j.jobId} className="hover:bg-slate-800/30">
                  <td className={`${td} text-white font-medium`}>
                    {j.name}
                    {j.survey && <span className="block text-[11px] text-amber-300/90">{j.survey}</span>}
                    <span className="block text-[11px] text-slate-500">{bytes(j.size)}</span>
                  </td>
                  <td className={`${td} text-right font-mono text-cyan-300`}>{j.points.toLocaleString()}</td>
                  <td className={`${td} text-right font-mono text-slate-300 hidden sm:table-cell`}>
                    {j.photos}
                    {j.photosLeft ? <span className="text-amber-400"> (+{j.photosLeft})</span> : null}
                  </td>
                  <td className={`${td} text-slate-300 max-w-[200px] truncate hidden md:table-cell`} title={j.grid}>
                    {j.grid || "—"}
                  </td>
                  <td className={`${td} text-slate-400 whitespace-nowrap hidden sm:table-cell`}>{fmtDateTime(new Date(j.updated || j.keptAt).toISOString())}</td>
                  <td className={`${td} text-right`}>
                    <a
                      href={`/api/admin/jobs?userId=${encodeURIComponent(u.id)}&jobId=${encodeURIComponent(j.jobId)}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" /> Job
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>

      <section className="space-y-3">
        <Head title={`Slope Calculator calculations (${data.slope.length})`} text="Kept in the account from the Windows program or the web app." />
        {data.slope.length === 0 ? (
          <Empty icon={TrendingUp} title="No Slope Calculator calculations" />
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {data.slope.map((s) => (
              <li key={s.id} className={`${card} px-4 py-3 flex items-start gap-3`}>
                <TrendingUp className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate">{s.name}</p>
                  {s.summary && <p className="text-[11.5px] text-slate-400">{s.summary}</p>}
                  <p className="text-[11px] text-slate-500">
                    Saved {ago(s.savedAt)} · {bytes(s.size)}
                  </p>
                </div>
                <button onClick={() => deleteSlope(s.id, s.name)} className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer" title="Delete">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <Head title={`Traverse & Level jobs (${data.traverseJobs})`} text="Traverses and level runs saved in the app. View shows the points and the adjusted results." />
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <TraverseUserJobs adminFetch={adminFetch} userId={u.id} who={u.email} onToast={onToast} onChanged={reload} />
        </div>
      </section>
    </div>
  );
}
