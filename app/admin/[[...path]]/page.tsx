import { notFound, redirect } from "next/navigation";
import LegacyScreen from "@/components/admin/LegacyScreen";
import { requireAdmin } from "@/lib/admin/session";
import { adminScreen, appPath } from "@/lib/admin/routes";

// Every admin screen that isn't a page of its own yet (docs/ADMIN-REDESIGN.md): /admin,
// /admin/releases?app=roadpro, /admin/settings/security … (lib/admin/routes.ts). A page of its own
// (app/admin/people) takes its address over from here.
export default async function AdminScreenPage({ params, searchParams }: { params: Promise<{ path?: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const { path = [] } = await params;
  const screen = adminScreen(`/admin${path.length ? `/${path.join("/")}` : ""}`, await searchParams);
  // People has pages of its own; anything else unknown is not found
  if (!screen || screen.section === "users") notFound();
  // the Toolkit's overview and PCs moved to its app pages
  if (screen.section === "toolkit" && (!screen.part || screen.part === "overview")) redirect(appPath("toolkit"));
  if (screen.section === "toolkit" && screen.part === "pcs") redirect(appPath("toolkit", "pcs"));
  return <LegacyScreen section={screen.section} part={screen.part} />;
}
