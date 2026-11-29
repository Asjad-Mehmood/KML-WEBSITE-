"use client";

// Admin → a person: delete the account (typed confirmation), then back to the list.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { deletePerson } from "@/lib/admin/actions/people";

export default function PersonDelete({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const { toast } = useAdminFrame();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    const typed = prompt(`Delete ${name}'s account and everything in it: files, jobs, activity and sign-ins. This can't be undone.\n\nType DELETE to go on.`);
    if (typed?.trim().toUpperCase() !== "DELETE") return;
    setBusy(true);
    const r = await deletePerson(id);
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    toast(`Deleted ${name}`);
    router.push("/admin/people");
  };
  return (
    <button onClick={run} disabled={busy} className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/10 cursor-pointer disabled:opacity-50" title="Delete the account" aria-label="Delete the account">
      <Trash2 className="w-4 h-4" aria-hidden />
    </button>
  );
}
