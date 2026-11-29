"use client";

// Admin → an app: the links to its pages.
import { GitBranch, LayoutGrid, Monitor, Settings, Users } from "lucide-react";
import RouteTabs from "@/components/admin/ui/RouteTabs";
import { appPath } from "@/lib/admin/routes";

/** The apps with switches of their own (components/admin/apps/AppSettingsScreen.tsx) */
export const APPS_WITH_SETTINGS = ["excel-to-kml", "traverse", "slope", "toolkit"];

export default function AppNav({ app, people, pcs }: { app: string; people?: number; pcs?: number }) {
  return (
    <RouteTabs
      label="The app's pages"
      tabs={[
        { href: appPath(app), label: "Overview", icon: LayoutGrid },
        { href: appPath(app, "people"), label: "People and versions", short: "People", icon: Users, count: people },
        { href: appPath(app, "pcs"), label: "Toolkit PCs", short: "PCs", icon: Monitor, count: pcs },
        { href: appPath(app, "versions"), label: "Versions", icon: GitBranch },
        ...(APPS_WITH_SETTINGS.includes(app) ? [{ href: appPath(app, "settings"), label: "Settings", icon: Settings }] : []),
      ]}
    />
  );
}
