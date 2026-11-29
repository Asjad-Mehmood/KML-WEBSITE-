import type { Metadata } from "next";
import { prisma } from "@/lib/db/prisma";
import AdminFrame from "@/components/admin/AdminFrame";
import type { AdminCounts } from "@/components/admin/nav";
import { requireAdmin } from "@/lib/admin/session";

// Every admin page: the admin check on the server, then the frame (menu, header, search).
// Admins sign in on the regular sign-in page; someone signed in who isn't an admin gets the
// site's "page not found". Each page checks again (lib/admin/session.ts).
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

/** The numbers in the menu that don't depend on the open page; a part that fails is left out */
async function menuCounts(): Promise<AdminCounts> {
  const one = <T,>(p: Promise<T>) => p.catch(() => undefined);
  const [people, newMessages, pending] = await Promise.all([
    one(prisma.user.count()),
    one(prisma.contactMessage.count({ where: { status: "new" } })),
    one(prisma.$queryRawUnsafe<{ c: bigint }[]>(`SELECT COUNT(*) c FROM "reviews" WHERE "status" = 'pending'`)),
  ]);
  return { people, newMessages, pendingReviews: pending ? Number(pending[0]?.c ?? 0) : undefined };
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const counts = await menuCounts();
  return (
    <AdminFrame admin={admin} counts={counts}>
      {children}
    </AdminFrame>
  );
}
