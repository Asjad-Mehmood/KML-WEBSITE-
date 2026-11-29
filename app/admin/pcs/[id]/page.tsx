import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Monitor } from "lucide-react";
import ForgetPc from "@/components/admin/apps/ForgetPc";
import { APP_LOOK, ago } from "@/components/admin/apps/meta";
import CopyButton from "@/components/admin/ui/CopyButton";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { PersonLink } from "@/components/admin/ui/EntityLink";
import { pcDetail } from "@/lib/admin/queries/apps";
import { appDef } from "@/lib/products/appOverview";
import { appPath, pcPath } from "@/lib/admin/routes";
import { requireAdmin } from "@/lib/admin/session";

// Admin → a PC with the Survey Toolkit: whose it is, every program on it against its newest version,
// and everything the Toolkit did on it (installs, updates, failures, opens).
type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const d = await pcDetail((await params).id).catch(() => null);
  return { title: `${d?.pc.name || "PC"} · Admin` };
}

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const card = "rounded-2xl border border-slate-800 bg-slate-900/60";

export default async function PcPage({ params }: Params) {
  await requireAdmin();
  const { id } = await params;
  const d = await pcDetail(id);
  if (!d) notFound();
  const { pc, programs, events, others } = d;
  const failures = events.filter((e) => e.action === "failed").length;

  return (
    <div className="space-y-5">
      <Link href="/admin/pcs" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white">
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden /> PCs
      </Link>
      <header className="flex flex-wrap items-start gap-3">
        <span className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center shrink-0">
          <Monitor className="w-6 h-6 text-teal-300" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-1">
            {pc.name || "A PC"} <CopyButton label="Copy the link to this page" link className="p-1.5" />
          </h2>
          <p className="text-xs text-slate-400">
            {pc.windows || "Windows"} · first seen {new Date(pc.firstSeen).toLocaleDateString(undefined, { dateStyle: "medium" })} · last seen {ago(pc.lastSeen)}
          </p>
          <p className="mt-1 text-sm">
            {pc.userId ? (
              <PersonLink id={pc.userId} className="font-semibold text-blue-400 hover:underline">
                {pc.userName || pc.email || "Its person"}
              </PersonLink>
            ) : (
              "No account"
            )}
            {pc.email && <span className="text-slate-500"> · {pc.email}</span>}
          </p>
        </div>
        <ForgetPc id={pc.id} name={pc.name || "this PC"} />
      </header>

      <div className="grid gap-5 lg:grid-cols-5">
        <section className={`${card} lg:col-span-2 overflow-hidden`}>
          <h3 className="px-5 pt-4 pb-2 text-sm font-bold text-white">Programs on it</h3>
          <ul className="divide-y divide-slate-800/60">
            {programs.map((p) => {
              const look = APP_LOOK[p.id];
              const Icon = look?.icon ?? Monitor;
              return (
                <li key={p.id} className="px-5 py-3 flex items-center gap-3">
                  <Icon className={`w-4 h-4 shrink-0 ${look?.tone ?? "text-slate-400"}`} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <Link href={appDef(p.id) ? appPath(p.id, "pcs") : "#"} className="text-sm font-semibold text-white hover:text-blue-400">
                      {appDef(p.id)?.name ?? p.id}
                    </Link>
                    <span className="block text-[11px] text-slate-500">
                      {p.version ? `v${p.version}` : "version not known"}
                      {p.latest && p.state === "behind" ? ` · newest v${p.latest}` : ""}
                    </span>
                  </span>
                  <StatusBadge status={p.state} />
                </li>
              );
            })}
          </ul>
          {others.length > 0 && (
            <div className="px-5 py-3 border-t border-slate-800 text-xs text-slate-400">
              Their other PCs:{" "}
              {others.map((o, i) => (
                <span key={o.id}>
                  {i > 0 && ", "}
                  <Link href={pcPath(o.id)} className="text-blue-400 hover:underline">
                    {o.name || "A PC"}
                  </Link>
                </span>
              ))}
            </div>
          )}
        </section>

        <section className={`${card} lg:col-span-3 overflow-hidden`}>
          <h3 className="px-5 pt-4 pb-2 text-sm font-bold text-white">
            What the Toolkit did here <span className="font-normal text-slate-500">· {events.length} {events.length === 1 ? "event" : "events"}{failures ? `, ${failures} failed` : ""}</span>
          </h3>
          {events.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-slate-500">Nothing yet.</p>
          ) : (
            <ol className="divide-y divide-slate-800/60 max-h-[640px] overflow-y-auto">
              {events.map((e) => (
                <li key={e.id} className={`px-5 py-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 ${e.action === "failed" ? "bg-rose-500/5" : ""}`}>
                  <StatusBadge status={e.action} />
                  <Link href={appDef(e.tool) ? appPath(e.tool) : "#"} className="text-sm font-semibold text-slate-200 hover:underline">
                    {appDef(e.tool)?.name ?? e.tool}
                  </Link>
                  <span className="font-mono text-xs text-slate-400">
                    {e.fromVersion && e.toVersion && e.fromVersion !== e.toVersion ? `${e.fromVersion} → ${e.toVersion}` : e.toVersion || e.fromVersion}
                  </span>
                  <span className="ml-auto text-[11px] text-slate-500 whitespace-nowrap">{when(e.at)}</span>
                  {e.message && <span className="basis-full text-[11.5px] text-slate-400 break-words">{e.message}</span>}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
