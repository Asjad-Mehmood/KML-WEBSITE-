// One set of colours and words for a status, everywhere in Admin.
const TONES: Record<string, [string, string]> = {
  current: ["Up to date", "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"],
  behind: ["Older version", "bg-amber-500/10 text-amber-300 border-amber-500/30"],
  unknown: ["Version not known", "bg-slate-500/10 text-slate-300 border-slate-600"],
  failed: ["Failed", "bg-rose-500/10 text-rose-300 border-rose-500/30"],
  installed: ["Installed", "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"],
  updated: ["Updated", "bg-blue-500/10 text-blue-300 border-blue-500/30"],
  uninstalled: ["Uninstalled", "bg-slate-500/10 text-slate-300 border-slate-600"],
  opened: ["Opened", "bg-violet-500/10 text-violet-300 border-violet-500/30"],
};

export default function StatusBadge({ status, label }: { status: string; label?: string }) {
  const [word, tone] = TONES[status] ?? [status, "bg-slate-500/10 text-slate-300 border-slate-600"];
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10.5px] font-bold whitespace-nowrap ${tone}`}>{label ?? word}</span>;
}
