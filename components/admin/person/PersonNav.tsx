"use client";

// Admin → a person: the links to their pages, with how many things each holds.
import { Activity, Briefcase, Download, FolderArchive, LayoutGrid, MapPinned, Monitor, Star, UserCog } from "lucide-react";
import RouteTabs from "@/components/admin/ui/RouteTabs";
import { derived } from "@/components/admin/person/derived";
import { personPath } from "@/lib/admin/routes";
import type { Person } from "@/components/admin/person/parts";

export default function PersonNav({ data }: { data: Person }) {
  const d = derived(data);
  const at = (t: string) => personPath(data.user.id, t);
  return (
    <RouteTabs
      label="Their pages"
      tabs={[
        { href: at(""), label: "Summary", icon: LayoutGrid },
        { href: at("files"), label: "Files", icon: FolderArchive, count: d.counts?.files ?? d.files.length },
        { href: at("points"), label: "Points", icon: MapPinned, count: d.pointsTotal },
        { href: at("jobs"), label: "Jobs & calculations", short: "Jobs", icon: Briefcase, count: d.jobsTotal },
        { href: at("activity"), label: "Activity", icon: Activity, count: d.counts?.activities ?? d.activities.length },
        { href: at("downloads"), label: "Downloads", icon: Download, count: d.counts?.downloads ?? d.downloads.length },
        { href: at("devices"), label: "Toolkit PCs", short: "PCs", icon: Monitor, count: data.toolkit.pcs.length },
        { href: at("feedback"), label: "Reviews & messages", short: "Feedback", icon: Star, count: d.feedbackTotal },
        { href: at("account"), label: "Account", icon: UserCog, alert: d.blocked || d.emailState === "waiting" },
      ]}
    />
  );
}
