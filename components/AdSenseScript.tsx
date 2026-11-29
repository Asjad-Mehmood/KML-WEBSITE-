"use client";

import { usePathname } from "next/navigation";

export const ADSENSE_CLIENT = "ca-pub-4156816627216510";

// Pages without ads: sign-in, account, admin and the apps. Ads there earn little, can sit next
// to sign-in forms (against AdSense policy) and slow down the tools people work in.
const NO_ADS = [
  "/login", "/register", "/forgot-password", "/reset-password", "/dashboard", "/admin", "/app",
  "/link", "/app-signin", "/welcome", "/unsubscribe", "/download/thanks",
];

/**
 * Google AdSense, only on public pages. A plain async script, so it is in the page's HTML (React
 * moves it into <head>): AdSense's site check reads the HTML and missed the script when next/script
 * added it later with JavaScript. async: it never holds up the page.
 */
export default function AdSenseScript() {
  const path = usePathname() || "/";
  if (NO_ADS.some((p) => path === p || path.startsWith(`${p}/`))) return null;
  return (
    <script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
      crossOrigin="anonymous"
    />
  );
}
