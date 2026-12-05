import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import LegalShell from "./LegalShell";
import { GUIDES, guideBySlug } from "@/lib/content/guides";
import { SITE_NAME, SITE_URL, jsonLd } from "@/lib/content/site";
import WebAppLink from "./WebAppLink";
import { BreadcrumbStructuredData } from "./StructuredData";
import { TRAVERSE_APP } from "@/lib/products/traverse";
import { SLOPE_APP } from "@/lib/products/slope";

const primary = "!no-underline inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] !text-white text-[14px] font-semibold";
const secondary = "!no-underline inline-flex items-center px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 !text-slate-700 text-[14px] font-semibold";

const fmt = (iso: string) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// A guide page: article text, a call to action, and links to the other guides
export default function GuideLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  const guide = guideBySlug(slug)!;
  // the rest of its own section first, then the others, six in all
  const others = [
    ...GUIDES.filter((g) => g.slug !== slug && g.category === guide.category),
    ...GUIDES.filter((g) => g.category !== guide.category),
  ].slice(0, 6);
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    datePublished: guide.published,
    dateModified: guide.updated ?? guide.published,
    mainEntityOfPage: `${SITE_URL}/guides/${slug}`,
    image: `${SITE_URL}/assets/og-image.jpg`,
    // a named author with a page about them: Google weighs who wrote a how-to
    author: { "@type": "Person", name: "Asjad Mehmood", url: `${SITE_URL}/about` },
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: `${SITE_URL}/assets/icon-512.png` } },
  };
  return (
    <LegalShell
      title={guide.title}
      updated={fmt(guide.updated ?? guide.published)}
      crumbs={
        <nav aria-label="Breadcrumb" className="mb-3 text-[13px] text-slate-500">
          <Link href="/guides">Guides</Link>
          <span className="mx-1.5" aria-hidden>/</span>
          <span>{guide.category}</span>
        </nav>
      }
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(article) }} />
      <BreadcrumbStructuredData name={guide.title} path={`/guides/${slug}`} parents={[{ name: "Guides", path: "/guides" }]} />
      <p className="!text-[17px] !text-slate-600">{guide.description}</p>
      {children}
      <div className="not-prose mt-12 rounded-2xl bg-slate-50 border border-slate-200 p-6">
        {guide.product === "traverse" ? (
          <>
            <p className="!mb-3 font-semibold text-slate-900">Adjust your own traverse or level book</p>
            <div className="flex flex-wrap gap-2.5">
              <Link href={TRAVERSE_APP} className={primary}>
                Open Traverse &amp; Level <ArrowRight className="w-4 h-4" aria-hidden />
              </Link>
              <Link href="/tools/traverse-adjustment" className={secondary}>
                Free traverse calculator
              </Link>
            </div>
          </>
        ) : guide.product === "slope" ? (
          <>
            <p className="!mb-3 font-semibold text-slate-900">Work out your slopes and levels</p>
            <div className="flex flex-wrap gap-2.5">
              <Link href={SLOPE_APP} className={primary}>
                Open Slope Calculator <ArrowRight className="w-4 h-4" aria-hidden />
              </Link>
              <Link href="/tools/slope-calculator" className={secondary}>
                Quick slope calculator
              </Link>
            </div>
          </>
        ) : guide.product === "pfm" ? (
          <>
            <p className="!mb-3 font-semibold text-slate-900">Keep every project folder in order</p>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/project-folder-manager#download" className={primary}>
                Get Project Folder Manager free <ArrowRight className="w-4 h-4" aria-hidden />
              </Link>
              <Link href="/project-folder-manager#screens" className={secondary}>
                See how it looks
              </Link>
            </div>
          </>
        ) : guide.product === "roadpro" ? (
          <>
            <p className="!mb-3 font-semibold text-slate-900">Draw your next road with RoadPro</p>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/roadpro#download" className={primary}>
                Get RoadPro free <ArrowRight className="w-4 h-4" aria-hidden />
              </Link>
              <Link href="/roadpro#demo" className={secondary}>
                Watch the demo
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="!mb-3 font-semibold text-slate-900">Try it with your own sheet</p>
            <div className="flex flex-wrap gap-2.5">
              <WebAppLink className={primary}>
                Open the web app <ArrowRight className="w-4 h-4" aria-hidden />
              </WebAppLink>
              <Link href="/convert" className={secondary}>
                Find your grid
              </Link>
            </div>
          </>
        )}
      </div>
      <h2>More guides</h2>
      <ul>
        {others.map((o) => (
          <li key={o.slug}>
            <Link href={`/guides/${o.slug}`}>{o.title}</Link>
          </li>
        ))}
      </ul>
      <p>
        <Link href="/guides">All {GUIDES.length} guides</Link>
      </p>
    </LegalShell>
  );
}
