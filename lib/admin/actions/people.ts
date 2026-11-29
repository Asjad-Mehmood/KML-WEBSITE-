"use server";

// Admin → People: the changes to an account (Server Actions). Each checks the admin session,
// checks its input, writes the admin log, then has the person's pages load again.
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { logAdmin } from "@/lib/admin/adminLog";
import { adminForAction } from "@/lib/admin/session";
import { describeAccountChanges } from "@/lib/auth/accountChanges";
import { markVerified } from "@/lib/auth/emailVerify";
import { adminRemove as removeSlopeJob } from "@/lib/products/slopeJobs";
import { personPath } from "@/lib/admin/routes";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

const req = async () => ({ headers: (await headers()) as unknown as Headers });
const fail = (e: unknown, fallback: string): ActionResult => ({ ok: false, error: e instanceof Error && e.message ? e.message : fallback });
const text = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface PersonForm {
  name: string;
  email: string;
  organization: string;
  role: string;
  /** empty: unchanged (an edit) */
  password: string;
}

function checked(f: PersonForm, isNew: boolean): PersonForm | string {
  const out = { name: text(f.name), email: text(f.email).toLowerCase(), organization: text(f.organization), role: text(f.role, 60) || "Surveyor", password: typeof f.password === "string" ? f.password.trim() : "" };
  if (!out.name) return "Type their name.";
  if (!EMAIL.test(out.email)) return "Type a real email address.";
  if ((isNew || out.password) && out.password.length < 8) return "The password needs at least 8 characters.";
  return out;
}

/** Changes the name, email, organisation, role or password */
export async function updatePerson(id: string, form: PersonForm): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    const f = checked(form, false);
    if (typeof f === "string") return { ok: false, error: f };
    const before = await db.findUserById(id);
    if (!before) return { ok: false, error: "This account doesn't exist any more." };
    const body: Record<string, unknown> = { name: f.name, email: f.email, organization: f.organization, role: f.role };
    if (f.password) body.password = f.password;
    const updated = await db.updateUser(id, body);
    const change = describeAccountChanges(before, updated, !!f.password);
    if (change.changed) {
      // the change shows in their own activity too
      await db
        .recordActivity({ userId: updated.id, userEmail: updated.email, userName: updated.name, action: "settings_update", title: `${change.title} (by admin)`, details: `${change.details}\nChanged by: ${admin.email}` })
        .catch((e) => console.error("Couldn't log the account change:", e));
    }
    await logAdmin(admin, "account.update", `${updated.name} <${updated.email}>`, change.details, await req());
    revalidatePath(personPath(id), "layout");
    revalidatePath("/admin/people");
    return { ok: true, id };
  } catch (e) {
    return fail(e, "Couldn't save.");
  }
}

/** A new account, already confirmed (an admin made it) */
export async function createPerson(form: PersonForm): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    const f = checked(form, true);
    if (typeof f === "string") return { ok: false, error: f };
    if (await db.findUserByEmail(f.email)) return { ok: false, error: "There is already an account with this email." };
    const user = await db.createUser({
      name: f.name,
      email: f.email,
      password: f.password,
      organization: f.organization || "Independent Surveyor",
      role: f.role,
      ipAddress: "",
      location: "",
      hasFullAccess: f.role === "ADMIN",
    });
    await markVerified(user.id, "admin").catch(() => {});
    await logAdmin(admin, "account.create", `${user.name} <${user.email}>`, `Role: ${user.role || ""}`, await req());
    revalidatePath("/admin/people");
    return { ok: true, id: user.id };
  } catch (e) {
    return fail(e, "Couldn't add the account.");
  }
}

/** Deletes the account and everything in it */
export async function deletePerson(id: string): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    if (admin.id === id) return { ok: false, error: "You can't delete your own account here." };
    const gone = await db.findUserById(id);
    if (!gone) return { ok: false, error: "This account doesn't exist any more." };
    await db.deleteUser(id);
    await logAdmin(admin, "account.delete", `${gone.name} <${gone.email}>`, "", await req());
    revalidatePath("/admin/people");
    return { ok: true };
  } catch (e) {
    return fail(e, "Couldn't delete the account.");
  }
}

/** Deletes every activity line of the person; their files, downloads and jobs stay */
export async function clearPersonActivity(id: string): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    const u = await db.findUserById(id);
    if (!u) return { ok: false, error: "This account doesn't exist any more." };
    await db.clearActivities(id);
    await logAdmin(admin, "account.clear-activity", `${u.name} <${u.email}>`, "", await req());
    revalidatePath(personPath(id), "layout");
    return { ok: true };
  } catch (e) {
    return fail(e, "Couldn't clear the activity.");
  }
}

/** Deletes one file the person kept */
export async function deletePersonFile(userId: string, fileId: string): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    const [u, file] = await Promise.all([db.findUserById(userId), db.getFileForDownload(fileId)]);
    if (!u || !file || file.record.userId !== userId) return { ok: false, error: "This file isn't in their account any more." };
    await db.deleteUserFile(fileId);
    await logAdmin(admin, "data.delete", `${u.name} <${u.email}>`, `File: ${file.record.fileName}`, await req());
    revalidatePath(personPath(userId), "layout");
    return { ok: true };
  } catch (e) {
    return fail(e, "Couldn't delete the file.");
  }
}

/** Deletes one Slope Calculator calculation of the person */
export async function deletePersonSlope(userId: string, jobId: string, name: string): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    if (!/^[A-Za-z0-9-]{8,64}$/.test(jobId)) return { ok: false, error: "Unknown calculation." };
    const u = await db.findUserById(userId);
    if (!u) return { ok: false, error: "This account doesn't exist any more." };
    if (!(await removeSlopeJob(jobId))) return { ok: false, error: "This calculation isn't there any more." };
    await logAdmin(admin, "data.delete", `${u.name} <${u.email}>`, `Slope calculation: ${text(name)}`, await req());
    revalidatePath(personPath(userId), "layout");
    return { ok: true };
  } catch (e) {
    return fail(e, "Couldn't delete the calculation.");
  }
}
