"use client";

// Sub-tabs that are links (/admin/people/123/files): the open one comes from the address.
import Link from "next/link";
import { usePathname } from "next/navigation";

export interface RouteTab {
  href: string;
  label: string;
  /** shorter, for a phone */
  short?: string;
  icon?: React.ElementType;
  count?: number;
  /** a dot: something there needs a look */
  alert?: boolean;
}

export default function RouteTabs({ tabs, label = "Parts" }: { tabs: RouteTab[]; label?: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="flex items-center gap-0.5 border-b border-[var(--adm-line)] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {tabs.map((t) => {
        const on = path === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            scroll={false}
            className={`relative flex items-center gap-1.5 px-3 py-3 text-[13px] font-bold border-b-2 whitespace-nowrap ${
              on ? "border-blue-500 text-blue-400" : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            {t.icon && <t.icon className="w-4 h-4 shrink-0" aria-hidden />}
            {t.short ? (
              <>
                <span className="sm:hidden">{t.short}</span>
                <span className="hidden sm:inline">{t.label}</span>
              </>
            ) : (
              t.label
            )}
            {t.count !== undefined && t.count > 0 && <span className="px-1.5 rounded-md text-[11px] font-mono bg-slate-800 text-slate-400">{t.count.toLocaleString()}</span>}
            {t.alert && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" aria-label="needs a look" />}
          </Link>
        );
      })}
    </nav>
  );
}
