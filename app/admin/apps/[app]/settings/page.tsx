import type { Metadata } from "next";
import AppSettingsScreen from "@/components/admin/apps/AppSettingsScreen";
import { appDef } from "@/lib/products/appOverview";
import { requireAdmin } from "@/lib/admin/session";

type Props = { params: Promise<{ app: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${appDef((await params).app)?.name ?? "App"}: settings · Admin` };
}

export default async function AppSettingsPage({ params }: Props) {
  await requireAdmin();
  return <AppSettingsScreen app={(await params).app} />;
}
