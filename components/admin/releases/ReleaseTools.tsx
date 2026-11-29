"use client";

// Admin → Releases → Add, import and tools (/admin/releases/manage?app=): adding, editing and
// importing releases, an app's review requests and introduction, and (with no app) the version
// board, every email and the opt-outs (components/admin/AdminReleases.tsx, loading in the browser).
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { adminFetch } from "@/components/admin/adminFetch";
import { adminPath } from "@/lib/admin/routes";

const AdminReleases = dynamic(() => import("@/components/admin/AdminReleases"));

export default function ReleaseTools({ app }: { app: string }) {
  const router = useRouter();
  const { toast, setCounts, peek } = useAdminFrame();
  // its "releases:<app>" links open this page for that app
  const show = (id: string) => {
    const [section, part] = id.split(":");
    router.push(section === "releases" ? `/admin/releases/manage${part ? `?app=${part}` : ""}` : adminPath(id));
  };
  return <AdminReleases key={app} app={app} adminFetch={adminFetch} onToast={toast} onShow={show} onCounts={(c) => setCounts({ releasesByApp: c })} onOpenAccount={peek} />;
}
