import type { Metadata } from "next";
import PcList from "@/components/admin/apps/PcList";
import { appDef } from "@/lib/products/appOverview";
import { appPath } from "@/lib/admin/routes";
import { requireAdmin } from "@/lib/admin/session";

// Admin → an app → Toolkit PCs: the PCs where the Survey Toolkit sees it, with its version on each.
type Props = { params: Promise<{ app: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${appDef((await params).app)?.name ?? "App"}: PCs · Admin` };
}

export default async function AppPcsPage({ params, searchParams }: Props) {
  await requireAdmin();
  const { app } = await params;
  return <PcList base={appPath(app, "pcs")} sp={await searchParams} app={app} />;
}
