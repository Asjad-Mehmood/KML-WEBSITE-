// A number on an admin page; the whole card links to the list behind it.
import Link from "next/link";

export default function StatCard({ label, value, sub, href, on = false }: { label: string; value: string | number; sub?: string; href?: string; on?: boolean }) {
  const inner = (
    <>
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-white tabular-nums">{typeof value === "number" ? value.toLocaleString() : value}</p>
      {sub && <p className="text-[11.5px] text-slate-400">{sub}</p>}
    </>
  );
  const cls = `block rounded-2xl border bg-slate-900/60 p-4 ${on ? "border-blue-500/60" : "border-slate-800"}`;
  return href ? (
    <Link href={href} aria-current={on ? "true" : undefined} className={`${cls} hover:border-slate-600`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
