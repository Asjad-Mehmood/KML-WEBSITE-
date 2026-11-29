import ReleasesNav from "@/components/admin/releases/ReleasesNav";
import { requireAdmin } from "@/lib/admin/session";

// Admin → Releases: the list, the emails sent, and the tools to add and import releases.
export default async function ReleasesLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="space-y-4">
      <ReleasesNav />
      {children}
    </div>
  );
}
