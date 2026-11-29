"use client";

// Admin → an email run: the progress, live while it goes out (the server sends it; this page only
// watches, and watching restarts a run that stopped), and pause / carry on / stop / send again.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pause, Play, RotateCcw, Square } from "lucide-react";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { adminFetch } from "@/components/admin/adminFetch";
import { controlRun, retryRun } from "@/lib/admin/actions/releases";
import { runPath } from "@/lib/admin/routes";

interface Run {
  id: string;
  status: string;
  total: number;
  sent: number;
  failed: number;
  lastError: string | null;
}

export default function RunLive({ initial }: { initial: Run }) {
  const router = useRouter();
  const { toast } = useAdminFrame();
  const [run, setRun] = useState(initial);
  const [busy, setBusy] = useState("");
  const ticks = useRef(0);

  useEffect(() => {
    if (run.status !== "sending") return;
    const t = setInterval(async () => {
      const r = await adminFetch(`/api/admin/broadcasts/${encodeURIComponent(run.id)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "watch" }) }).catch(() => null);
      const j = r?.ok ? await r.json().catch(() => null) : null;
      if (j?.broadcast) {
        setRun((o) => ({ ...o, status: j.broadcast.status, total: j.broadcast.total, sent: j.broadcast.sent, failed: j.broadcast.failed, lastError: j.broadcast.lastError }));
        // the recipients list below follows now and then, and once at the end
        if (++ticks.current % 4 === 0 || j.broadcast.status !== "sending") router.refresh();
      }
    }, 4000);
    return () => clearInterval(t);
  }, [run.id, run.status, router]);

  const act = async (what: "pause" | "resume" | "cancel" | "retry") => {
    if (what === "cancel" && !confirm("Stop for good? The people not reached yet won't get it from this run.")) return;
    setBusy(what);
    const r = what === "retry" ? await retryRun(run.id) : await controlRun(run.id, what);
    setBusy("");
    if (!r.ok) return toast(r.error, "error");
    if (what === "retry") {
      toast("Sending again to the ones it failed for");
      return router.push(runPath(r.id!));
    }
    setRun((o) => ({ ...o, status: what === "pause" ? "paused" : what === "resume" ? "sending" : "done" }));
    toast(what === "pause" ? "Paused" : what === "resume" ? "Carrying on" : "Stopped");
    router.refresh();
  };

  const done = run.sent + run.failed;
  const pct = run.total ? Math.round((done / run.total) * 100) : 100;
  const btn = "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50";
  const spin = (k: string, Icon: React.ElementType) => (busy === k ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Icon className="w-4 h-4" aria-hidden />);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p className="text-3xl font-extrabold text-white tabular-nums">
          {run.sent.toLocaleString()} <span className="text-base font-semibold text-slate-400">of {run.total.toLocaleString()} sent</span>
        </p>
        <p className="text-xs text-slate-400" aria-live="polite">
          {run.status === "sending" ? "Going out now; this updates by itself." : run.status === "paused" ? "Paused." : "Finished."}
          {run.failed ? ` ${run.failed} failed.` : ""}
        </p>
      </div>
      <span className="block h-3 rounded-full bg-slate-800 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <span className={`block h-full ${run.status === "paused" ? "bg-amber-400" : "bg-blue-500"} transition-all`} style={{ width: `${pct}%` }} />
      </span>
      {run.lastError && <p className="text-xs font-semibold text-amber-300">{run.lastError}</p>}
      <div className="flex flex-wrap gap-2">
        {run.status === "sending" && (
          <button onClick={() => act("pause")} disabled={!!busy} className={`${btn} bg-slate-800 hover:bg-slate-700 text-slate-200`}>
            {spin("pause", Pause)} Pause
          </button>
        )}
        {run.status === "paused" && (
          <button onClick={() => act("resume")} disabled={!!busy} className={`${btn} bg-blue-600 hover:bg-blue-500 text-white`}>
            {spin("resume", Play)} Carry on
          </button>
        )}
        {run.status !== "done" && (
          <button onClick={() => act("cancel")} disabled={!!busy} className={`${btn} bg-rose-500/10 hover:bg-rose-500/20 text-rose-300`}>
            {spin("cancel", Square)} Stop
          </button>
        )}
        {run.status === "done" && run.failed > 0 && (
          <button onClick={() => act("retry")} disabled={!!busy} className={`${btn} bg-blue-600 hover:bg-blue-500 text-white`}>
            {spin("retry", RotateCcw)} Send again to the {run.failed} it failed for
          </button>
        )}
      </div>
    </div>
  );
}
