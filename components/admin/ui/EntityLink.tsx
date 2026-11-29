"use client";

// One link for every mention of a person in Admin (docs/ADMIN-REDESIGN.md 4.5): a click opens the
// quick view over the page you are on; Ctrl / ⌘ / middle click or "open in new tab" opens their
// full page, as the address is the real one.
import Link from "next/link";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { personPath } from "@/lib/admin/routes";

export function PersonLink({ id, children, className = "", title }: { id: string; children: React.ReactNode; className?: string; title?: string }) {
  const { peek } = useAdminFrame();
  return (
    <Link
      href={personPath(id)}
      title={title}
      className={className}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        peek(id);
      }}
    >
      {children}
    </Link>
  );
}
