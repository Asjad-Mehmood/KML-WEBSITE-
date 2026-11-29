"use client";

// Admin → a PC → Forget it: it leaves the lists until its Toolkit reports again.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { forgetPc } from "@/lib/admin/actions/pcs";

export default function ForgetPc({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const { toast } = useAdminFrame();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (!confirm(`Forget ${name} and its history? It comes back the next time its Survey Toolkit reports.`)) return;
    setBusy(true);
    const r = await forgetPc(id);
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    toast(`Forgot ${name}`);
    router.push("/admin/pcs");
  };
  return (
    <button onClick={run} disabled={busy} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 cursor-pointer disabled:opacity-50">
      <Trash2 className="w-3.5 h-3.5" aria-hidden /> Forget this PC
    </button>
  );
}
