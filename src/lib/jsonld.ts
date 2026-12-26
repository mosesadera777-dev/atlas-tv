import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, absoluteUrl } from "@/config/site";
import type { Video } from "@/lib/feed";

/** Structured data builders. See https://schema.org for the vocabulary. */
export type JsonLdNode = Record<string, unknown>;

export interface Crumb {
  name: string;
  path: string;
}

export const breadcrumbList = (crumbs: Crumb[]): JsonLdNode => ({
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absoluteUrl(c.path) })),
});

export const website = (): JsonLdNode => ({
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  inLanguage: "en",
});

export const videoList = (videos: Video[]): JsonLdNode => ({
  "@type": "ItemList",
  itemListElement: videos.map((v, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "VideoObject",
      name: v.title,
      description: v.title,
      uploadDate: v.at,
      thumbnailUrl: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${v.id}`,
      url: `https://www.youtube.com/watch?v=${v.id}`,
    },
  })),
});
