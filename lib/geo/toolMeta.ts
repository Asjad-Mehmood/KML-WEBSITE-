import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { toolBySlug } from "@/lib/geo/tools";
import { openGraphFor } from "@/lib/content/site";

export function toolMetadata(slug: string): Metadata {
  const t = toolBySlug(slug)!;
  const path = `/tools/${slug}`;
  return {
    title: t.title.length > 42 ? { absolute: t.title } : t.title,
    description: t.description,
    alternates: { canonical: path },
    openGraph: openGraphFor(path, t.title, t.description),
  };
}

/**
 * /tools/<slug>/use, where each tool used to live on its own: it now sits at the top of its front
 * page, so the old address (and any shared link with values) goes there for good.
 */
export function toolUseRedirect(slug: string, params: Record<string, string | string[] | undefined>): never {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (typeof v === "string") q.set(k, v);
  const query = q.toString();
  permanentRedirect(`/tools/${slug}${query ? `?${query}` : ""}#calculator`);
}
