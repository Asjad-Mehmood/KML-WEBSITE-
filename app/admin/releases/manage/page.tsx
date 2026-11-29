import type { Metadata } from "next";
import Link from "next/link";
import ReleaseTools from "@/components/admin/releases/ReleaseTools";
import { one } from "@/components/admin/apps/meta";
import { RELEASE_APP_LIST } from "@/lib/admin/queries/releases";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Release tools · Admin" };

export default async function ReleaseToolsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const app = one(await searchParams, "app");
  return (
    <div className="space-y-4">
      <nav aria-label="App" className="flex flex-wrap gap-1.5">
        {[{ id: "", name: "Every app" }, ...RELEASE_APP_LIST].map((a) => (
          <Link
            key={a.id}
            href={`/admin/releases/manage${a.id ? `?app=${a.id}` : ""}`}
            aria-current={a.id === app ? "page" : undefined}
            className={`px-3 py-1 rounded-full border text-xs font-semibold ${a.id === app ? "bg-blue-600 border-blue-500 text-white" : "border-slate-700 text-slate-300 hover:border-slate-500"}`}
          >
            {a.name}
          </Link>
        ))}
      </nav>
      <ReleaseTools app={app} />
    </div>
  );
}
