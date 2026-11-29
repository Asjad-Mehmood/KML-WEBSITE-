import type { Metadata } from "next";
import AppOverviewScreen from "@/components/admin/apps/AppOverviewScreen";
import { appDef } from "@/lib/products/appOverview";
import { requireAdmin } from "@/lib/admin/session";

type Params = { params: Promise<{ app: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return { title: `${appDef((await params).app)?.name ?? "App"} · Admin` };
}

export default async function AppOverviewPage({ params }: Params) {
  await requireAdmin();
  const { app } = await params;
  return <AppOverviewScreen app={app} />;
}
