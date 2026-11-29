"use client";

// Admin → Releases: its pages.
import { Mail, Megaphone, PenLine } from "lucide-react";
import RouteTabs from "@/components/admin/ui/RouteTabs";

export default function ReleasesNav() {
  return (
    <RouteTabs
      label="Release pages"
      tabs={[
        { href: "/admin/releases", label: "Releases", icon: Megaphone },
        { href: "/admin/releases/emails", label: "Emails sent", short: "Emails", icon: Mail },
        { href: "/admin/releases/manage", label: "Add, import and tools", short: "Tools", icon: PenLine },
      ]}
    />
  );
}
