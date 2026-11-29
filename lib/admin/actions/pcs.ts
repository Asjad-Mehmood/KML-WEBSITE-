"use server";

// Admin → a PC: forget it (it comes back the next time its Survey Toolkit reports). Logged.
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { logAdmin } from "@/lib/admin/adminLog";
import { adminForAction } from "@/lib/admin/session";
import { pcDetail } from "@/lib/admin/queries/apps";
import { removeDevice } from "@/lib/toolkit/store";
import type { ActionResult } from "@/lib/admin/actions/people";

export async function forgetPc(id: string): Promise<ActionResult> {
  try {
    const admin = await adminForAction();
    const d = await pcDetail(id);
    if (!d) return { ok: false, error: "This PC isn't there any more." };
    if (!(await removeDevice(id))) return { ok: false, error: "This PC isn't there any more." };
    await logAdmin(admin, "toolkit.device", `${d.pc.name || "A PC"} (${d.pc.email ?? d.pc.userId})`, `PC ${id}`, { headers: (await headers()) as unknown as Headers });
    revalidatePath("/admin/pcs");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't forget the PC." };
  }
}
