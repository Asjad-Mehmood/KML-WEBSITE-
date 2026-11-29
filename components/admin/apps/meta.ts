// Admin → Apps: each program's icon and colour, and small helpers the app pages share.
import { Compass, FileSpreadsheet, FolderTree, LayoutGrid, PenTool, Route, TrendingUp, type LucideIcon } from "lucide-react";

export const APP_LOOK: Record<string, { icon: LucideIcon; tone: string }> = {
  "excel-to-kml": { icon: FileSpreadsheet, tone: "text-blue-400" },
  traverse: { icon: Compass, tone: "text-violet-400" },
  slope: { icon: TrendingUp, tone: "text-cyan-400" },
  "auto-draft": { icon: PenTool, tone: "text-orange-400" },
  roadpro: { icon: Route, tone: "text-amber-400" },
  "folder-manager": { icon: FolderTree, tone: "text-teal-400" },
  toolkit: { icon: LayoutGrid, tone: "text-emerald-400" },
};

export const ago = (iso: string | null | undefined, now = Date.now()) => {
  if (!iso) return "—";
  const m = Math.round((now - Date.parse(iso)) / 60000);
  if (m < 2) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 48 * 60) return `${Math.round(m / 60)} h ago`;
  const d = Math.round(m / 1440);
  return d < 60 ? `${d} days ago` : new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

/** "+12%" against the period before, or "new" */
export function change(cur: number, prev: number): { text: string; up: boolean | null } {
  if (!prev) return { text: cur ? "new" : "—", up: cur ? true : null };
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { text: `${pct > 0 ? "+" : ""}${pct}%`, up: pct === 0 ? null : pct > 0 };
}

/** Search parameters as one value each */
export const one = (sp: Record<string, string | string[] | undefined>, k: string) => {
  const v = sp[k];
  return ((Array.isArray(v) ? v[0] : v) || "").trim().slice(0, 120);
};

/** The same address with some parameters changed (empty: removed) */
export function withParams(path: string, sp: Record<string, string | string[] | undefined>, changes: Record<string, string | number | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v) p.set(k, v);
  for (const [k, v] of Object.entries(changes)) {
    if (v === undefined || v === "" || (v === 1 && k === "page")) p.delete(k);
    else p.set(k, String(v));
  }
  const s = p.toString();
  return `${path}${s ? `?${s}` : ""}`;
}
