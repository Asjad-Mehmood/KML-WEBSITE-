"use client";

// Admin → a release → Email it: to whom (with how many each would reach), a test to yourself first,
// then the run starts on the server and its page shows it going out.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, Loader2, Send } from "lucide-react";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { emailRelease, testRelease } from "@/lib/admin/actions/releases";
import { runPath } from "@/lib/admin/routes";

type Who = "app" | "all" | "behind";

export default function EmailRelease({ id, appName, counts }: { id: string; appName: string; counts: Record<Who, number> }) {
  const router = useRouter();
  const { toast } = useAdminFrame();
  const [who, setWho] = useState<Who>("app");
  const [busy, setBusy] = useState<"" | "test" | "send">("");
  const options: [Who, string, string][] = [
    ["app", `People who use ${appName}`, "who downloaded or used it"],
    ["behind", "People on an older version", "the Toolkit, the app or their last download says so"],
    ["all", "Everyone with an account", "who confirmed their email"],
  ];
  const test = async () => {
    setBusy("test");
    const r = await testRelease(id);
    setBusy("");
    toast(r.ok ? "Test sent to your email" : r.error, r.ok ? "success" : "error");
  };
  const send = async () => {
    const n = counts[who];
    if (!n) return toast("No one to send it to: everyone there has it already, or stopped release emails", "error");
    if (!confirm(`Email this release to ${n.toLocaleString()} ${n === 1 ? "person" : "people"}? It goes out on the server, a batch at a time, within the daily limits.`)) return;
    setBusy("send");
    const r = await emailRelease(id, who, true);
    setBusy("");
    if (!r.ok) return toast(r.error, "error");
    toast("Sending");
    router.push(runPath(r.id!));
  };
  return (
    <div className="space-y-3">
      <fieldset className="space-y-1.5">
        <legend className="sr-only">To whom</legend>
        {options.map(([v, label, hint]) => (
          <label key={v} className={`flex items-start gap-2.5 px-3 py-2 rounded-xl border cursor-pointer ${who === v ? "border-blue-500/60 bg-blue-500/10" : "border-slate-800 hover:border-slate-700"}`}>
            <input type="radio" name="who" checked={who === v} onChange={() => setWho(v)} className="mt-1 accent-blue-500" />
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-white">{label}</span>
              <span className="block text-[11.5px] text-slate-400">{hint}</span>
            </span>
            <span className="text-sm font-bold tabular-nums text-slate-200">{counts[v].toLocaleString()}</span>
          </label>
        ))}
      </fieldset>
      <p className="text-[11.5px] text-slate-500">The numbers leave out people who got this release already or stopped release emails.</p>
      <div className="flex flex-wrap gap-2">
        <button onClick={test} disabled={!!busy} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer disabled:opacity-50">
          {busy === "test" ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <FlaskConical className="w-4 h-4" aria-hidden />} Send me a test
        </button>
        <button onClick={send} disabled={!!busy} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50">
          {busy === "send" ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Send className="w-4 h-4" aria-hidden />} Email {counts[who].toLocaleString()}
        </button>
      </div>
    </div>
  );
}
