import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Monitor } from "lucide-react";
import AppNav from "@/components/admin/apps/AppNav";
import { APP_LOOK } from "@/components/admin/apps/meta";
import { isAppId, newestVersion } from "@/lib/admin/queries/apps";
import { appDef } from "@/lib/products/appOverview";
import { appById } from "@/lib/products/releases";
import { appPath } from "@/lib/admin/routes";
import { requireAdmin } from "@/lib/admin/session";

// Admin → an app: its name, newest version and links, over each of its pages
// (/admin/apps/[app], …/people, …/pcs, …/versions, …/settings).
export default async function AppLayout({ params, children }: { params: Promise<{ app: string }>; children: React.ReactNode }) {
  await requireAdmin();
  const { app } = await params;
  if (!isAppId(app)) notFound();
  const def = appDef(app)!;
  const rel = appById(app);
  const latest = await newestVersion(app);
  const look = APP_LOOK[app];
  const Icon = look?.icon ?? Monitor;
  return (
    <div className="space-y-4">
      <Link href="/admin/apps" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white">
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden /> Apps
      </Link>
      <header className="flex flex-wrap items-center gap-3">
        <span className="w-11 h-11 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
          <Icon className={`w-5 h-5 ${look?.tone ?? "text-slate-300"}`} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">{def.name}</h2>
          <p className="text-xs text-slate-400">
            Newest{" "}
            <Link href={appPath(app, "versions")} className="font-mono font-semibold text-slate-200 hover:underline">
              {latest ? `v${latest}` : "—"}
            </Link>
            {" · "}
            <Link href={`/admin/releases?app=${app}`} className="hover:underline">
              Releases
            </Link>
            {" · "}
            <Link href={`/admin/downloads?app=${app}`} className="hover:underline">
              Downloads
            </Link>
            {" · "}
            <Link href={`/admin/activity?app=${app}`} className="hover:underline">
              Activity
            </Link>
            {" · "}
            <Link href={`/admin/reviews`} className="hover:underline">
              Reviews
            </Link>
          </p>
        </div>
        <span className="flex items-center gap-1.5">
          {rel?.href && (
            <a href={rel.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200">
              <ExternalLink className="w-3.5 h-3.5" aria-hidden /> Its page
            </a>
          )}
          {rel?.github && (
            <a href={`https://github.com/${rel.github}/releases`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200">
              <ExternalLink className="w-3.5 h-3.5" aria-hidden /> GitHub
            </a>
          )}
        </span>
      </header>
      <AppNav app={app} />
      {children}
    </div>
  );
}
