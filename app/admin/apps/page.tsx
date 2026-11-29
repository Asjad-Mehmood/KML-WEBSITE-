import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Download, ExternalLink, Monitor, Users } from "lucide-react";
import { APP_LOOK, change } from "@/components/admin/apps/meta";
import { appsAtAGlance, type AppGlance } from "@/lib/admin/queries/apps";
import { appPath } from "@/lib/admin/routes";
import { requireAdmin } from "@/lib/admin/session";

// Admin → Apps: every program on one page, its last 30 days against the 30 before. Every number
// opens the list behind it.
export const metadata: Metadata = { title: "Apps · Admin" };

function Metric({ icon: Icon, label, value, prev, href, bad = false }: { icon: React.ElementType; label: string; value: number; prev?: number; href: string; bad?: boolean }) {
  const c = prev === undefined ? null : change(value, prev);
  const good = c?.up == null ? null : bad ? !c.up : c.up;
  return (
    <Link href={href} className="block rounded-xl px-3 py-2 hover:bg-[var(--adm-hover)]">
      <span className="flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
        <Icon className="w-3 h-3" aria-hidden /> {label}
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="text-xl font-extrabold text-white tabular-nums">{value.toLocaleString()}</span>
        {c && (
          <span className={`inline-flex items-center text-[11px] font-bold ${good == null ? "text-slate-500" : good ? "text-emerald-400" : "text-rose-400"}`}>
            {c.up === true && <ArrowUpRight className="w-3 h-3" aria-hidden />}
            {c.up === false && <ArrowDownRight className="w-3 h-3" aria-hidden />}
            {c.text}
          </span>
        )}
      </span>
    </Link>
  );
}

function AppCard({ a }: { a: AppGlance }) {
  const look = APP_LOOK[a.id];
  const Icon = look?.icon ?? Monitor;
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
          <Icon className={`w-5 h-5 ${look?.tone ?? "text-slate-300"}`} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <Link href={appPath(a.id)} className="text-[15px] font-extrabold text-white hover:text-blue-400">
            {a.name}
          </Link>
          <p className="text-xs text-slate-400">
            Newest{" "}
            <Link href={appPath(a.id, "versions")} className="font-mono font-semibold text-slate-200 hover:underline">
              {a.latest ? `v${a.latest}` : "—"}
            </Link>
            {" · "}
            <Link href={`/admin/releases?app=${a.id}`} className="hover:underline">
              {a.releases} {a.releases === 1 ? "release" : "releases"}
            </Link>
          </p>
        </div>
        {a.github && (
          <a href={`https://github.com/${a.github}/releases`} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800" title="Its releases on GitHub" aria-label="Its releases on GitHub">
            <ExternalLink className="w-4 h-4" aria-hidden />
          </a>
        )}
      </div>
      <div className="grid grid-cols-2 gap-1 -mx-1">
        <Metric icon={Download} label="Downloads" value={a.downloads.cur} prev={a.downloads.prev} href={`/admin/downloads?app=${a.id}`} />
        <Metric icon={Users} label="People using it" value={a.people.cur} prev={a.people.prev} href={appPath(a.id, "people")} />
        <Metric icon={AlertTriangle} label="Problems" value={a.errors.cur} prev={a.errors.prev} href={`/admin/activity?app=${a.id}`} bad />
        <Metric icon={Monitor} label="On Toolkit PCs" value={a.pcs} href={appPath(a.id, "pcs")} />
      </div>
      {a.pcsBehind > 0 && (
        <Link href={`${appPath(a.id, "pcs")}?status=behind`} className="text-[12px] font-semibold text-amber-300 hover:underline">
          {a.pcsBehind} {a.pcsBehind === 1 ? "PC has" : "PCs have"} an older version →
        </Link>
      )}
    </section>
  );
}

export default async function AppsPage() {
  await requireAdmin();
  const apps = await appsAtAGlance(30);
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">The last 30 days against the 30 before. Every number opens the list behind it.</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {apps.map((a) => (
          <AppCard key={a.id} a={a} />
        ))}
      </div>
      <p className="text-xs text-slate-500">
        Every PC with the Survey Toolkit:{" "}
        <Link href="/admin/pcs" className="text-blue-400 hover:underline">
          PCs
        </Link>
      </p>
    </div>
  );
}
