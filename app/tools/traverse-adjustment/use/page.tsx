import { toolUseRedirect } from "@/lib/geo/toolMeta";

// The tool is on its front page now: old links and shared links (with their values) go there
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  toolUseRedirect("traverse-adjustment", await searchParams);
}
