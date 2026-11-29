import type { Metadata } from "next";
import PcList from "@/components/admin/apps/PcList";
import { requireAdmin } from "@/lib/admin/session";

// Admin → PCs: every PC with the Survey Toolkit, its person and the programs on it.
export const metadata: Metadata = { title: "PCs · Admin" };

export default async function PcsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  return <PcList base="/admin/pcs" sp={await searchParams} />;
}
