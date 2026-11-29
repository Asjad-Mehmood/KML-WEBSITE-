"use client";

// Admin → a review: publish, hide, send back to waiting, delete.
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { useModerate } from "@/components/admin/reviews/ReviewTable";

export default function ReviewActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const { busy, run } = useModerate();
  const btn = "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50";
  const icon = (k: string, Icon: React.ElementType) => (busy === k ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Icon className="w-4 h-4" aria-hidden />);
  return (
    <div className="flex flex-wrap gap-2">
      {status !== "published" && (
        <button onClick={() => run([id], "published")} disabled={!!busy} className={`${btn} bg-emerald-600 hover:bg-emerald-500 text-white`}>
          {icon("published", Eye)} Publish
        </button>
      )}
      {status !== "hidden" && (
        <button onClick={() => run([id], "hidden")} disabled={!!busy} className={`${btn} bg-slate-800 hover:bg-slate-700 text-slate-200`}>
          {icon("hidden", EyeOff)} Hide
        </button>
      )}
      {status !== "pending" && (
        <button onClick={() => run([id], "pending")} disabled={!!busy} className={`${btn} bg-slate-800 hover:bg-slate-700 text-slate-200`}>
          {icon("pending", RotateCcw)} Back to waiting
        </button>
      )}
      <button onClick={() => run([id], "delete", () => router.push("/admin/reviews"))} disabled={!!busy} className={`${btn} bg-rose-500/10 hover:bg-rose-500/20 text-rose-300`}>
        {icon("delete", Trash2)} Delete
      </button>
    </div>
  );
}
