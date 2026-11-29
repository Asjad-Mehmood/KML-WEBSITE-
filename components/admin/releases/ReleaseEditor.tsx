"use client";

// Admin → a release → Edit: its version, date, title, "what's new" lines and link; or delete it.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Save, Trash2 } from "lucide-react";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { removeRelease, saveRelease, type ReleaseForm } from "@/lib/admin/actions/releases";

const input = "w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-base sm:text-sm text-white focus:outline-none focus:border-blue-500";
const label = "block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1";

export default function ReleaseEditor({ id, initial }: { id: string; initial: ReleaseForm }) {
  const router = useRouter();
  const { toast } = useAdminFrame();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof ReleaseForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await saveRelease(id, f);
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    toast("Saved");
    setOpen(false);
    router.refresh();
  };
  const remove = async () => {
    if (!confirm(`Delete ${initial.version}? Its emails' history goes too. This can't be undone.`)) return;
    const r = await removeRelease(id, `${initial.app} ${initial.version}`);
    if (!r.ok) return toast(r.error, "error");
    toast(`Deleted ${initial.version}`);
    router.push(`/admin/releases?app=${initial.app}`);
  };
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer">
        <Pencil className="w-3.5 h-3.5" aria-hidden /> Edit
      </button>
    );
  return (
    <form onSubmit={save} className="space-y-3 rounded-2xl border border-slate-700 bg-slate-900 p-4">
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block">
          <span className={label}>Version</span>
          <input required value={f.version} onChange={set("version")} className={input} />
        </label>
        <label className="block">
          <span className={label}>Released</span>
          <input type="date" required value={f.releasedAt} onChange={set("releasedAt")} className={input} />
        </label>
      </div>
      <label className="block">
        <span className={label}>Title</span>
        <input value={f.title} onChange={set("title")} className={input} />
      </label>
      <label className="block">
        <span className={label}>What&apos;s new, one line each</span>
        <textarea rows={8} value={f.notes} onChange={set("notes")} className={`${input} font-mono text-[13px]`} />
      </label>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block">
          <span className={label}>Link</span>
          <input value={f.link} onChange={set("link")} className={input} placeholder="/roadpro" />
        </label>
        <label className="block">
          <span className={label}>Link&apos;s words</span>
          <input value={f.linkLabel} onChange={set("linkLabel")} className={input} placeholder="Download it" />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Save className="w-4 h-4" aria-hidden />} Save
        </button>
        <button type="button" onClick={() => (setF(initial), setOpen(false))} className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer">
          Cancel
        </button>
        <button type="button" onClick={remove} className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 cursor-pointer">
          <Trash2 className="w-3.5 h-3.5" aria-hidden /> Delete
        </button>
      </div>
    </form>
  );
}
