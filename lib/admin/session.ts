// Admin pages and Server Actions: who is asking, checked on the server from the session cookie.
//
// The admin layout checks it once per page load, and every page and action checks it again
// (a layout is not re-run on every navigation, so it is never the only check).
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { onAdminHost, sessionHasAdminPower } from "@/lib/auth/adminHost";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
}

type Visitor = { state: "signed-out" } | { state: "other" } | { state: "admin"; user: AdminUser };

/** Nobody signed in, a signed-in admin, or someone else signed in (once per request) */
export const adminVisitor = cache(async (): Promise<Visitor> => {
  const jar = await cookies();
  const token = jar.get("surveyor_auth_token")?.value || jar.get("surveyor_session")?.value;
  if (!token) return { state: "signed-out" };
  // Not sessionForToken, which reads a database error as "signed out": here that would send a
  // real admin back to the sign-in page for no visible reason. The error page shows instead.
  try {
    const session = await db.validateSession(token);
    if (!session) return { state: "signed-out" };
    if (!sessionHasAdminPower(session.session, db.isAdmin(session.user))) return { state: "other" };
    return { state: "admin", user: { id: session.user.id, name: session.user.name, email: session.user.email } };
  } catch (err) {
    console.error("Admin: session check failed:", err);
    throw new Error("Admin couldn't check your sign-in. Please try again.");
  }
});

/**
 * For admin pages: the admin, or the sign-in page (nobody signed in) or the site's "page not found"
 * (someone signed in who isn't an admin).
 */
export async function requireAdmin(): Promise<AdminUser> {
  const v = await adminVisitor();
  if (v.state === "signed-out") redirect(onAdminHost(await headers()) ? "/login" : "/login?next=%2Fadmin");
  if (v.state !== "admin") notFound();
  return v.user;
}

/** For Server Actions: the admin, or an error the form shows */
export async function adminForAction(): Promise<AdminUser> {
  const v = await adminVisitor();
  if (v.state !== "admin") throw new Error("Your admin sign-in has ended. Sign in again.");
  return v.user;
}
