"use client";

// Admin → an app → Settings (/admin/apps/[app]/settings): its own switches and values, saved as
// they change (components/admin/AppTab.tsx AppSettings); the rest are in Admin → Settings.
import { useRouter } from "next/navigation";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { adminFetch } from "@/components/admin/adminFetch";
import { AppSettings, type SettingField } from "@/components/admin/AppTab";
import { EXCEL_FIELDS, SLOPE_FIELDS, TL_FIELDS, TOOLKIT_FIELDS } from "@/components/admin/apps/fields";
import { adminPath } from "@/lib/admin/routes";


const FIELDS: Record<string, { fields: SettingField[]; part?: string }> = {
  "excel-to-kml": { fields: EXCEL_FIELDS, part: "features" },
  traverse: { fields: TL_FIELDS, part: "traverse" },
  slope: { fields: SLOPE_FIELDS },
  toolkit: { fields: TOOLKIT_FIELDS, part: "toolkit" },
};

export default function AppSettingsScreen({ app }: { app: string }) {
  const router = useRouter();
  const { toast } = useAdminFrame();
  const f = FIELDS[app];
  if (!f) return <p className="text-sm text-slate-400">This program has no switches of its own. The site-wide ones are in Settings.</p>;
  return (
    <div className="max-w-2xl">
      <AppSettings adminFetch={adminFetch} onToast={toast} onShow={(id) => router.push(adminPath(id))} fields={f.fields} part={f.part} />
    </div>
  );
}
