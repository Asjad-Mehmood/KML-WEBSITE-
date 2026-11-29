// The admin menu, grouped by topic (components/admin/AdminShell.tsx draws it; lib/admin/routes.ts
// gives each item its address). The numbers come from the admin layout (people, waiting messages
// and reviews) and from the open screen (per-app counts it has loaded).
import {
  Activity,
  Boxes,
  Monitor,
  BarChart3,
  Compass,
  CreditCard,
  Download,
  FileSpreadsheet,
  Files,
  FolderTree,
  Gauge,
  Globe,
  Inbox,
  LayoutGrid,
  Megaphone,
  PenTool,
  Route,
  ScrollText,
  Send,
  Settings,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import type { AdminGroup } from "@/components/admin/AdminShell";
import { ACTIVITY_APPS, DOWNLOAD_TABS, FILE_APPS, REVIEW_APPS, SETTINGS_SECTIONS, TOOLKIT_SECTIONS } from "@/components/admin/menus";
import { PROGRAMS } from "@/lib/products/programs";
import type { AdminScreen } from "@/lib/admin/routes";

export interface AdminCounts {
  people?: number;
  newMessages?: number;
  pendingReviews?: number;
  activities?: number;
  downloads?: number;
  points?: number;
  traverseJobs?: number;
  slopeJobs?: number;
  /** per app, from the open screen */
  activityByApp?: Record<string, number>;
  downloadsByApp?: Record<string, number>;
  filesByApp?: Record<string, number>;
  releasesByApp?: Record<string, number>;
  reviewsByApp?: Record<string, number>;
}

const sum = (r?: Record<string, number>) => (r && Object.keys(r).length ? Object.values(r).reduce((s, n) => s + n, 0) : undefined);

export function adminGroups(c: AdminCounts, screen: AdminScreen | null): AdminGroup[] {
  const part = (s: string) => (screen?.section === s ? screen.part : "");
  const activityApp = part("activities");
  const downloadsApp = part("downloads");
  const filesApp = part("files");
  const releasesApp = part("releases");
  const reviewsApp = part("reviews");
  const toolkitPart = part("toolkit");
  const settingsPart = part("settings");
  return [
    {
      label: "Overview",
      sections: [
        { id: "overview", label: "Dashboard", icon: BarChart3, text: "Accounts, downloads and what people did lately, at a glance" },
        { id: "usage", label: "Usage", icon: Gauge, text: "Monthly active people against the goal before a paid plan, and who uses the programs most" },
        { id: "payments", label: "Payments", icon: CreditCard, text: "Switch the paid plans on and off, the free limits and prices, the Paddle set-up checklist, and giving Pro" },
      ],
    },
    {
      label: "People",
      sections: [
        { id: "users", label: "People", icon: Users, text: "Every account: who they are, where from, what they downloaded and whether their email is confirmed", count: c.people },
        {
          id: "activities",
          label: "Activity",
          icon: Activity,
          text: activityApp
            ? `Everything in ${ACTIVITY_APPS.find((a) => a.id === activityApp)?.name ?? activityApp}: what people do, downloads and sign-ins`
            : "Everything across the apps and tools: what people do, downloads, sign-ins and the Toolkit",
          count: c.activities,
          sub: ACTIVITY_APPS.map((a) => ({ id: a.id, label: a.name, count: c.activityByApp?.[a.id] })),
        },
        {
          id: "downloads",
          label: "Downloads",
          icon: Download,
          text: downloadsApp
            ? `Every download of ${DOWNLOAD_TABS.find((a) => a.id === downloadsApp)?.name ?? downloadsApp}: by whom, which version and from where`
            : "Every program download: by whom, which version and from where",
          count: c.downloads,
          sub: DOWNLOAD_TABS.map((a) => ({ id: a.id, label: a.name, count: c.downloadsByApp?.[a.id] })),
        },
      ],
    },
    {
      label: "Data",
      sections: [
        {
          id: "files",
          label: "Files",
          icon: Files,
          text: filesApp
            ? `Everything people keep from ${FILE_APPS.find((a) => a.id === filesApp)?.name ?? filesApp}: files, jobs and calculations`
            : "Files, jobs and calculations people keep in their accounts, app by app",
          count: sum(c.filesByApp),
          sub: FILE_APPS.map((a) => ({ id: a.id, label: a.name, count: c.filesByApp?.[a.id] })),
        },
        { id: "conversions", label: "Points", icon: Globe, text: "The converted points in saved files", count: c.points },
      ],
    },
    {
      label: "Apps",
      sections: [
        { id: "apps", label: "All apps", icon: LayoutGrid, text: "Every program at a glance: downloads, people, problems and PCs, against the month before" },
        { id: "excel", label: "Excel to KML", icon: FileSpreadsheet, text: "Everything about Excel to KML: downloads, people, versions, points, grids, problems and its settings" },
        { id: "traverse", label: "Traverse & Level", icon: Compass, text: "Everything about Traverse & Level: downloads, people, versions, jobs and results, sharing, problems, its settings and every job", count: c.traverseJobs },
        { id: "slope", label: "Slope Calculator", icon: TrendingUp, text: "Everything about Slope Calculator: downloads, people, versions, calculations, projects, problems, its settings and every calculation", count: c.slopeJobs },
        { id: "autodraft", label: "Auto Drafting", icon: PenTool, text: "Everything about Auto Drafting: downloads, people, versions, the drawings saved, the PCs with it, Toolkit installs and failures, and its releases on GitHub" },
        { id: "roadpro", label: "RoadPro", icon: Route, text: "Everything about RoadPro: downloads, the PCs with it and their versions, Toolkit installs and failures, and its releases on GitHub" },
        { id: "pfm", label: "Project Folder Manager", icon: FolderTree, text: "Everything about Project Folder Manager: downloads, the PCs with it and their versions, Toolkit installs and failures, and its releases on GitHub" },
        {
          id: "toolkit",
          label: "Survey Toolkit",
          icon: Boxes,
          text: toolkitPart
            ? `Survey Toolkit: ${TOOLKIT_SECTIONS.find((x) => x.id === toolkitPart)?.label ?? toolkitPart}`
            : "Everything about the Survey Toolkit: downloads, people, every PC and its version, installs, updates and failures, GitHub and who may use it",
          sub: TOOLKIT_SECTIONS.filter((x) => x.id !== "overview" && x.id !== "pcs").map((x) => ({ id: x.id, label: x.label })),
        },
        { id: "pcs", label: "PCs", icon: Monitor, text: "Every PC with the Survey Toolkit: whose it is, the programs on it and their versions, and what the Toolkit did" },
      ],
    },
    {
      label: "Engage",
      sections: [
        {
          id: "releases",
          label: "Releases",
          icon: Megaphone,
          text: releasesApp
            ? `${PROGRAMS.find((a) => a.id === releasesApp)?.name ?? releasesApp}: its versions, the emails about them, review requests`
            : "Every app's versions, every release, the emails sent and who stopped them",
          sub: PROGRAMS.map((a) => ({ id: a.id, label: a.name, count: c.releasesByApp?.[a.id] })),
        },
        {
          id: "reviews",
          label: "Reviews",
          icon: Star,
          text: reviewsApp ? `${REVIEW_APPS.find((a) => a.id === reviewsApp)?.name ?? reviewsApp}: its reviews to publish or hide` : "Star ratings and comments: publish the good ones, hide the rest",
          count: c.pendingReviews || undefined,
          attention: (c.pendingReviews ?? 0) > 0,
          sub: REVIEW_APPS.map((a) => ({ id: a.id, label: a.name, count: c.reviewsByApp?.[a.id] || undefined })),
        },
        { id: "messages", label: "Messages", icon: Inbox, text: "What people sent through the contact form", count: c.newMessages || undefined, attention: (c.newMessages ?? 0) > 0 },
        { id: "mail", label: "Email", icon: Send, text: "Write an email to one person, people you pick, everyone who uses an app, or everyone" },
      ],
    },
    {
      label: "System",
      sections: [
        {
          id: "settings",
          label: "Settings",
          icon: Settings,
          text: settingsPart
            ? `${SETTINGS_SECTIONS.find(([id]) => id === settingsPart)?.[1] ?? "Settings"}: change it and save; it's live on the site within a minute`
            : "Sign-ups, email confirmation, the home page, announcements and maintenance",
          sub: SETTINGS_SECTIONS.map(([id, label]) => ({ id, label })),
        },
        { id: "log", label: "Admin log", icon: ScrollText, text: "Every change made in Admin: who, what and when" },
      ],
    },
  ];
}
