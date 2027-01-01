import type { Metadata } from "next";
import { SITE_NAME, absoluteUrl } from "@/config/site";

const OG_IMAGE = {
  url: "/og/atlas-tv.png",
  width: 1200,
  height: 630,
  alt: "Atlas TV: free football and live television on one dial",
};

/**
 * Title, description, canonical and social tags for one page. Every indexable
 * page goes through here, so none can inherit another page's canonical.
 */
export function pageMetadata({ title, description, path, hidden }: { title: string; description: string; path: string; /** Not for search engines: a page with nothing to offer them. */ hidden?: boolean }): Metadata {
  const url = absoluteUrl(path);
  return {
    title,
    description,
    ...(hidden && { robots: { index: false, follow: true } }),
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE_NAME, type: "website", locale: "en_US", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}

/** Cuts text at a word boundary so that search engines do not cut it for us. */
export function clip(text: string, max = 158): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "")}…`;
}
