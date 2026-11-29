import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "../context/AuthContext";
import AdSenseScript from "../components/AdSenseScript";
import { LaterNotices, PageNotices, SignInWindow } from "@/components/SiteOverlays";
import { DEFAULT_TITLE, FACEBOOK_DOMAIN_VERIFICATION, FACEBOOK_PAGE_ID, OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/content/site";
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from "next/script";
import { ADMIN_THEME_SCRIPT } from "@/lib/admin/theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0071e3",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    // company pages: "… · SurveyX Digital"; Excel to KML's own sections keep "… | Excel to KML"
    // (lib/content/site.ts EXCEL_TITLE: their layouts and pages), so their search results stay as they are
    template: "%s · SurveyX Digital",
  },
  description: SITE_DESCRIPTION,
  authors: [{ name: "Asjad Mehmood" }],
  creator: "Asjad Mehmood",
  publisher: SITE_NAME,
  applicationName: SITE_NAME,
  category: "technology",
  manifest: "/site.webmanifest",
  // /favicon.ico comes from app/favicon.ico (16–256 px). Google needs a square icon of 48 px or more.
  icons: {
    icon: [
      { url: "/assets/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/assets/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/assets/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  // Each indexable page sets its own canonical; pages without one (sign-in etc.) are noindex
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
    images: [OG_IMAGE],
  },
  // Only the card type: X reads each page's own title, description and image from its Open
  // Graph tags, so a shared grid or guide page shows that page and not the home page
  twitter: {
    card: "summary_large_image",
  },
  formatDetection: { telephone: false, address: false, email: false },
  // Proves to Meta that we own the site's domain (Business Suite → Brand safety → Domains)
  ...(FACEBOOK_DOMAIN_VERIFICATION ? { other: { "facebook-domain-verification": FACEBOOK_DOMAIN_VERIFICATION } } : {}),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} antialiased scroll-smooth`}
      // Admin's light mode is set on <html> before the page shows (the script in <head>)
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://api.github.com" />


        <meta name="google-adsense-account" content="ca-pub-5279736504936799" />

        {/* Ties the site to the official Facebook Page (needs property=, which Metadata can't set) */}
        <meta property="fb:pages" content={FACEBOOK_PAGE_ID} />

        {/* Drop-down lists that open inside the Survey Toolkit's window; does nothing in a browser.
            Deferred: it runs once the page is read, without holding up the first paint. */}
        <script src="/toolkit-selects.js" defer />

        {/* Admin's light mode, set before an admin page shows so it never flashes dark (lib/admin/theme.ts) */}
        <Script id="admin-theme" strategy="beforeInteractive">{`if(location.pathname.indexOf("/admin")===0){${ADMIN_THEME_SCRIPT}}`}</Script>
      </head>
      <body className="min-h-screen bg-white text-[#1d1d1f] selection:bg-[#0071e3]/20 selection:text-[#0071e3]">
        <AuthProvider>
          {children}
          <SignInWindow />
          <PageNotices />
          {/* "Your download is starting": what Windows SmartScreen may show, for every program; and the review prompt */}
          <LaterNotices />
        </AuthProvider>
        <AdSenseScript />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
