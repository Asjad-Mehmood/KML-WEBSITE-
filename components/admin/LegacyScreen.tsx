"use client";

// The admin screens not yet rebuilt as server pages (docs/ADMIN-REDESIGN.md, phases 2 to 7), each at
// its own address (app/admin/[[...path]]/page.tsx). They load their data in the browser as before;
// a link between them is a real address (lib/admin/routes.ts), and a person opens in the quick view.
import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { ViewerFile } from "@/components/FileViewer";
import { ADMIN_REFRESH_EVENT, useAdminFrame } from "@/components/admin/AdminFrame";
import { adminFetch } from "@/components/admin/adminFetch";
import type { ToolkitSection } from "@/components/admin/menus";
import { formatLocationDisplay } from "@/components/admin/format";
import { adminPath, type AdminSectionId } from "@/lib/admin/routes";
import type { AdminStats, ConversionItem, DownloadItem, UserActivityItem, UserItem } from "@/lib/admin/adminTypes";

const AdminOverview = dynamic(() => import("@/components/admin/AdminOverview"));
const AdminMessages = dynamic(() => import("@/components/admin/AdminMessages"));
const AdminMail = dynamic(() => import("@/components/admin/AdminMail"));
const AdminDownloads = dynamic(() => import("@/components/admin/AdminDownloads"));
const AdminReviews = dynamic(() => import("@/components/admin/AdminReviews"));
const AdminReleases = dynamic(() => import("@/components/admin/AdminReleases"));
const SettingsPanel = dynamic(() => import("@/components/admin/SettingsPanel"));
const AdminPoints = dynamic(() => import("@/components/admin/AdminPoints"));
const AdminTraverse = dynamic(() => import("@/components/admin/AdminTraverse"));
const AdminSlope = dynamic(() => import("@/components/admin/AdminSlope"));
const AdminToolkit = dynamic(() => import("@/components/admin/AdminToolkit"));
const AdminExcelToKml = dynamic(() => import("@/components/admin/AdminExcelToKml"));
const AdminProgram = dynamic(() => import("@/components/admin/AdminProgram"));
const AdminLog = dynamic(() => import("@/components/admin/AdminLog"));
const AdminUsage = dynamic(() => import("@/components/admin/AdminUsage"));
const AdminPayments = dynamic(() => import("@/components/admin/AdminPayments"));
const AdminActivity = dynamic(() => import("@/components/admin/AdminActivity"));
const AdminFiles = dynamic(() => import("@/components/admin/AdminFiles"));
const FileViewer = dynamic(() => import("@/components/FileViewer"));
const AppSettings = dynamic(() => import("@/components/admin/AppTab").then((m) => m.AppSettings));

const PROGRAM_OF: Partial<Record<AdminSectionId, "roadpro" | "auto-draft" | "folder-manager">> = { roadpro: "roadpro", autodraft: "auto-draft", pfm: "folder-manager" };

/** The dashboard's data: only for the dashboard (it moves to the server in phase 6) */
function useOverviewData(on: boolean, reload: number) {
  const [d, setD] = useState<{
    stats: AdminStats | null;
    users: UserItem[];
    downloads: DownloadItem[];
    conversions: ConversionItem[];
    conversionsTotal: number;
    activities: UserActivityItem[];
    activitiesTotal: number;
  }>({ stats: null, users: [], downloads: [], conversions: [], conversionsTotal: 0, activities: [], activitiesTotal: 0 });
  useEffect(() => {
    if (!on) return;
    let live = true;
    const json = (url: string) => adminFetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    Promise.all([json("/api/admin/stats"), json("/api/admin/users"), json("/api/admin/downloads?limit=8"), json("/api/admin/conversions?limit=200"), json("/api/admin/activities")]).then(
      ([s, u, dl, cv, ac]) => {
        if (!live) return;
        setD({
          stats: s?.stats ?? null,
          users: u?.users ?? [],
          downloads: dl?.downloads ?? [],
          conversions: cv?.conversions ?? [],
          conversionsTotal: cv?.total ?? (cv?.conversions ?? []).length,
          activities: ac?.activities ?? [],
          activitiesTotal: ac?.total ?? (ac?.activities ?? []).length,
        });
      }
    );
    return () => {
      live = false;
    };
  }, [on, reload]);
  return d;
}

export default function LegacyScreen({ section, part }: { section: AdminSectionId; part: string }) {
  const router = useRouter();
  const { toast, setCounts, peek } = useAdminFrame();
  const [viewing, setViewing] = useState<ViewerFile | null>(null);
  // Refresh in the header: the screen loads its data again
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const again = () => setReload((n) => n + 1);
    window.addEventListener(ADMIN_REFRESH_EVENT, again);
    return () => window.removeEventListener(ADMIN_REFRESH_EVENT, again);
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [section, part]);

  const show = useCallback((id: string) => router.push(adminPath(id)), [router]);
  const overview = useOverviewData(section === "overview", reload);
  const common = { adminFetch, onToast: toast };
  const openAccount = peek;

  const clearActivities = async () => {
    if (!confirm("Clear the whole activity log for every person? This can't be undone.")) return;
    const res = await adminFetch("/api/admin/activities", { method: "DELETE" }).catch(() => null);
    if (res?.ok) {
      toast("Activity log cleared");
      setReload((n) => n + 1);
    } else toast("Couldn't clear the activity log", "error");
  };

  const body = (() => {
    switch (section) {
      case "overview":
        return (
          <AdminOverview
            stats={overview.stats}
            downloads={overview.downloads}
            users={overview.users}
            conversions={overview.conversions}
            conversionsTotal={overview.conversionsTotal}
            allActivities={overview.activities}
            activitiesTotal={overview.activitiesTotal}
            adminFetch={adminFetch}
            onShow={show}
            onTab={(t) => show(t)}
            onOpenUser={openAccount}
          />
        );
      case "activities":
        return <AdminActivity key={part} app={part} onCounts={(c) => setCounts({ activityByApp: c })} {...common} onClearAll={clearActivities} onOpenAccount={openAccount} />;
      case "downloads":
        return <AdminDownloads key={part} app={part} {...common} onCounts={(c) => setCounts({ downloadsByApp: c })} place={formatLocationDisplay} onOpenAccount={openAccount} />;
      case "files":
        return <AdminFiles key={part} app={part} onCounts={(c) => setCounts({ filesByApp: c })} {...common} onView={setViewing} onApp={(id) => show(`files:${id}`)} onOpenUser={openAccount} />;
      case "conversions":
        return <AdminPoints {...common} />;
      case "traverse":
        return <AdminTraverse {...common} onShow={show} onOpenAccount={openAccount} />;
      case "slope":
        return <AdminSlope {...common} onShow={show} onOpenAccount={openAccount} />;
      case "excel":
        return <AdminExcelToKml {...common} onShow={show} onOpenAccount={openAccount} />;
      case "roadpro":
      case "autodraft":
      case "pfm":
        return <AdminProgram key={section} app={PROGRAM_OF[section]!} {...common} onShow={show} onOpenAccount={openAccount} />;
      case "toolkit":
        return part ? (
          <AdminToolkit {...common} embedded part={part as ToolkitSection} onPart={(s) => show(`toolkit:${s}`)} />
        ) : (
          <AdminProgram
            app="toolkit"
            {...common}
            onShow={show}
            onOpenAccount={openAccount}
            extra={
              <div className="grid lg:grid-cols-2 gap-4">
                <AppSettings
                  {...common}
                  onShow={show}
                  fields={[
                    {
                      key: "toolkitPublic",
                      kind: "switch",
                      label: "Open to everyone",
                      on: "Everyone with an account can download and use the Survey Toolkit.",
                      off: "Only the testers in Access (below) can download and use it.",
                    },
                  ]}
                />
              </div>
            }
            footer={() => (
              <section className="pt-4 border-t border-[var(--adm-line)] space-y-3">
                <h2 className="text-lg font-extrabold text-white">In detail</h2>
                <AdminToolkit {...common} embedded part="overview" onPart={(s) => show(`toolkit:${s}`)} />
              </section>
            )}
          />
        );
      case "log":
        return <AdminLog {...common} />;
      case "releases":
        return <AdminReleases key={part} app={part} {...common} onShow={show} onCounts={(c) => setCounts({ releasesByApp: c })} onOpenAccount={openAccount} />;
      case "reviews":
        return (
          <AdminReviews
            key={part}
            app={part}
            {...common}
            onCounts={(n) => setCounts({ pendingReviews: n })}
            onPerApp={(c) => setCounts({ reviewsByApp: c })}
            onShow={show}
            onOpenAccount={openAccount}
          />
        );
      case "mail":
        return <AdminMail {...common} />;
      case "usage":
        return <AdminUsage adminFetch={adminFetch} />;
      case "payments":
        return <AdminPayments adminFetch={adminFetch} />;
      case "messages":
        return <AdminMessages {...common} onCounts={(n) => setCounts({ newMessages: n })} />;
      case "settings":
        return <SettingsPanel {...common} part={part} />;
      default:
        return null;
    }
  })();

  return (
    <>
      {/* Refresh remounts the screen, so it loads its data again */}
      <div key={reload} className="flex flex-col gap-8">
        {body}
      </div>
      <FileViewer file={viewing} onClose={() => setViewing(null)} />
    </>
  );
}
