import { NextRequest, NextResponse } from "next/server";
import { logAdmin } from "@/lib/admin/adminLog";
import { getAdminSession } from "@/lib/auth/adminAuth";
import { db } from "@/lib/db";
import { describeAccountChanges } from "@/lib/auth/accountChanges";
import { loadPerson } from "@/lib/admin/queries/person";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession(req);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized: Admin privileges required" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const person = await loadPerson(id);
    if (!person) return NextResponse.json({ error: "User not found" }, { status: 404 });
    return NextResponse.json(person);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to retrieve user details";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession(req);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized: Admin privileges required" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const before = await db.findUserById(id);
    const updated = await db.updateUser(id, body);

    // Activity log on the surveyor's account: what the admin changed
    if (before) {
      const change = describeAccountChanges(before, updated, typeof body.password === "string" && body.password.trim() !== "");
      if (change.changed) {
        await db
          .recordActivity({
            userId: updated.id,
            userEmail: updated.email,
            userName: updated.name,
            action: "settings_update",
            title: `${change.title} (by admin)`,
            details: `${change.details}\nChanged by: ${admin.user.email}`,
          })
          .catch((e) => console.error("Couldn't log the account change:", e));
      }
    }

    await logAdmin(admin.user, "account.update", `${updated.name} <${updated.email}>`, before ? describeAccountChanges(before, updated, typeof body.password === "string" && body.password.trim() !== "").details : "", req);
    return NextResponse.json({
      success: true,
      user: db.sanitizeUser(updated),
      message: "User updated successfully",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update user";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession(req);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized: Admin privileges required" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const gone = await db.findUserById(id);
    await db.deleteUser(id);
    await logAdmin(admin.user, "account.delete", gone ? `${gone.name} <${gone.email}>` : id, "", req);
    return NextResponse.json({ success: true, message: "User deleted successfully" });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to delete user";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
