import type { Metadata, Viewport } from "next";
import { Archivo, Azeret_Mono } from "next/font/google";
import "./globals.css";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import TvSet from "@/components/TvSet";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, withBase } from "@/config/site";
import { displayScript } from "@/lib/display-script";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
// Readouts only (times, bitrates, coordinates), so it is not worth a preload.
const azeret = Azeret_Mono({ subsets: ["latin"], weight: "400", variable: "--font-azeret", display: "swap", preload: false });

/*
 * No canonical here on purpose. A canonical in the root layout is inherited by
 * every page that forgets its own, which tells Google they are all copies of
 * the homepage. Pages build theirs with pageMetadata() in lib/metadata.ts.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}: free football and live TV on one dial`, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  manifest: withBase("/manifest.webmanifest"),
  // Next.js adds favicon.ico, which ends at 48 pixels. Google recommends a larger icon for its results.
  icons: {
    icon: [{ url: withBase("/icons/v1-favicon-192.png"), sizes: "192x192", type: "image/png" }],
    apple: [{ url: withBase("/icons/v1-apple-touch-icon.png"), sizes: "180x180" }],
  },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef1f4" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1014" },
  ],
  viewportFit: "cover", // use the whole screen on phones with a notch
};

/**
 * The player lives in this layout, so the picture keeps going while people browse. Do not move pages into a route
 * group such as (site): Next.js puts a "!" in its file names, and Cloudflare answers those with endless redirects.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${azeret.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: displayScript }} />
      </head>
      <body className="antialiased">
        <a href="#main" className="key key-main fixed left-3 top-3 z-[70] -translate-y-20 focus-visible:translate-y-0">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
        <TvSet />
      </body>
    </html>
  );
}
