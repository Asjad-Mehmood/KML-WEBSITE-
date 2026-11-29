"use client";

// Admin → Reviews: "Publish the good ones" and the rule that publishes good reviews by themselves.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { adminFetch } from "@/components/admin/adminFetch";
import { publishGoodReviews } from "@/lib/admin/actions/releases";

export default function ReviewTools({ app, waiting }: { app: string; waiting: number }) {
  const router = useRouter();
  const { toast } = useAdminFrame();
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState<number | null>(null);
  useEffect(() => {
    adminFetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => j.success && setAuto(Number(j.settings.reviewAutoPublish ?? 0)))
      .catch(() => {});
  }, []);
  const good = async () => {
    if (!confirm("Publish every waiting review with 4 or 5 stars, a comment and nothing that needs a look?")) return;
    setBusy(true);
    const r = await publishGoodReviews(app);
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    toast(`Published ${r.id}`);
    router.refresh();
  };
  const saveAuto = async (n: number) => {
    const r = await adminFetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reviewAutoPublish: n }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.success) return toast(j.error || "Couldn't save", "error");
    setAuto(n);
    toast(n ? `Reviews with ${n} stars or more publish by themselves` : "Every review waits for you");
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {waiting > 0 && (
        <button onClick={good} disabled={busy} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Sparkles className="w-4 h-4" aria-hidden />} Publish the good ones
        </button>
      )}
      {auto !== null && (
        <label className="inline-flex items-center gap-2 text-xs text-slate-400">
          Publish by themselves:
          <select value={auto} onChange={(e) => saveAuto(Number(e.target.value))} className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white">
            <option value={0}>Never, every review waits</option>
            <option value={5}>5 stars</option>
            <option value={4}>4 stars or more</option>
          </select>
        </label>
      )}
    </div>
  );
}
