"use client";

// Admin → an app → Overview (/admin/apps/[app]): the app's numbers for a period against the one
// before, and its own parts (components/admin/AppTab.tsx and each app's component). Loads in the
// browser for now; a person opens in the quick view and every other link is an address.
import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ADMIN_REFRESH_EVENT, useAdminFrame } from "@/components/admin/AdminFrame";
import { adminFetch } from "@/components/admin/adminFetch";
import { adminPath } from "@/lib/admin/routes";

const AdminExcelToKml = dynamic(() => import("@/components/admin/AdminExcelToKml"));
const AdminTraverse = dynamic(() => import("@/components/admin/AdminTraverse"));
const AdminSlope = dynamic(() => import("@/components/admin/AdminSlope"));
const AdminProgram = dynamic(() => import("@/components/admin/AdminProgram"));
const AdminToolkit = dynamic(() => import("@/components/admin/AdminToolkit"));

export default function AppOverviewScreen({ app }: { app: string }) {
  const router = useRouter();
  const { toast, peek } = useAdminFrame();
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const again = () => setReload((n) => n + 1);
    window.addEventListener(ADMIN_REFRESH_EVENT, again);
    return () => window.removeEventListener(ADMIN_REFRESH_EVENT, again);
  }, []);
  // "toolkit:pcs" and the like are addresses too
  const show = useCallback((id: string) => router.push(adminPath(id)), [router]);
  const common = { adminFetch, onToast: toast, onShow: show, onOpenAccount: peek };

  const body =
    app === "excel-to-kml" ? (
      <AdminExcelToKml {...common} />
    ) : app === "traverse" ? (
      <AdminTraverse {...common} />
    ) : app === "slope" ? (
      <AdminSlope {...common} />
    ) : app === "toolkit" ? (
      <AdminProgram
        app="toolkit"
        {...common}
        footer={() => (
          <section className="pt-4 border-t border-[var(--adm-line)] space-y-3">
            <h2 className="text-lg font-extrabold text-white">In detail</h2>
            <AdminToolkit adminFetch={adminFetch} onToast={toast} embedded part="overview" onPart={(s) => show(`toolkit:${s}`)} />
          </section>
        )}
      />
    ) : (
      <AdminProgram app={app as "roadpro" | "auto-draft" | "folder-manager"} {...common} />
    );
  return (
    <div key={reload} className="flex flex-col gap-8">
      {body}
    </div>
  );
}
