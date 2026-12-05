import React from "react";
import { FAQS, HOME_FAQS, faqHighlights } from "@/lib/content/faqs";
import { APP_NAME, FACEBOOK_URL, INSTALLER_URL, LATEST_VERSION, SITE_DESCRIPTION, SITE_NAME, SITE_URL, jsonLd } from "@/lib/content/site";

// Schema.org JSON-LD. Everything here must match what the page visibly shows:
// no made-up ratings or reviews, and FAQ answers come from the same data as the FAQ section.

const ORGANIZATION_ID = `${SITE_URL}/#organization`;

function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}

/** Excel to KML as software: on the home page and on its own page (/features). `version` is the
 *  latest release's tag when it could be read; the version typed into site.ts stands in otherwise. */
function excelToKmlSoftware(version?: string | null) {
  return {
    "@type": "SoftwareApplication",
    "@id": `${SITE_URL}/#software`,
    name: APP_NAME,
    description: SITE_DESCRIPTION,
    url: `${SITE_URL}/features`,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "GIS / Surveying",
    operatingSystem: "Windows 10, Windows 11",
    downloadUrl: INSTALLER_URL,
    installUrl: `${SITE_URL}/download`,
    screenshot: `${SITE_URL}/assets/hero_geospatial.jpg`,
    image: `${SITE_URL}/assets/excel-to-kml-icon.png`,
    softwareVersion: (version || LATEST_VERSION).replace(/^v/, ""),
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: { "@id": ORGANIZATION_ID },
    author: { "@type": "Person", name: "Asjad Mehmood" },
    featureList: [
      "Convert Excel (XLSX) and CSV survey coordinates to Google Earth KML and KMZ",
      "Export DXF for AutoCAD and Civil 3D",
      "5,800+ EPSG coordinate systems, including QNG, UTM, DLTM and British National Grid",
      "Local site calibration from known control points (Helmert 2D)",
      "Point levels in Google Earth balloons, level profiles and level checks",
      "Boundary lines with length, perimeter and area in m² and hectares",
      "Site photos packed into KMZ placemark balloons",
      "PDF survey reports",
    ],
  };
}

/** Home page: who publishes the site, the site itself, and the software it offers. */
export function HomeStructuredData({ version }: { version?: string | null } = {}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": ORGANIZATION_ID,
            name: SITE_NAME,
            url: SITE_URL,
            logo: { "@type": "ImageObject", url: `${SITE_URL}/assets/icon-512.png`, width: 512, height: 512 },
            founder: { "@type": "Person", name: "Asjad Mehmood" },
            alternateName: "Excel to KML",
            ...(FACEBOOK_URL ? { sameAs: [FACEBOOK_URL] } : {}),
          },
          {
            "@type": "WebSite",
            "@id": `${SITE_URL}/#website`,
            name: SITE_NAME,
            url: SITE_URL,
            description: SITE_DESCRIPTION,
            inLanguage: "en",
            publisher: { "@id": ORGANIZATION_ID },
          },
          excelToKmlSoftware(version),
        ],
      }}
    />
  );
}

/** Excel to KML's own page: the same software, so Google ties the page to it */
export function ExcelToKmlStructuredData({ version }: { version?: string | null }) {
  return <JsonLd data={{ "@context": "https://schema.org", ...excelToKmlSoftware(version), publisher: { "@type": "Organization", "@id": ORGANIZATION_ID, name: SITE_NAME, url: SITE_URL } }} />;
}

/** FAQPage for pages that show the FAQ section (home and /faq). `short`: only the questions
 *  the classic home page's shorter FAQ shows; `home`: the home page's questions about every
 *  program. Either way the data matches what is on the page. */
export function FaqStructuredData({ short = false, home = false }: { short?: boolean; home?: boolean } = {}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: (home ? HOME_FAQS : short ? faqHighlights() : FAQS).map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      }}
    />
  );
}

/** Breadcrumb trail for a page one level below home. */
/** Home › (parents) › this page. `parents` are the section pages in between, such as Guides */
export function BreadcrumbStructuredData({ name, path, parents = [] }: { name: string; path: string; parents?: { name: string; path: string }[] }) {
  const trail = [{ name: "Home", path: "" }, ...parents, { name, path }];
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: `${SITE_URL}${t.path}` })),
      }}
    />
  );
}
