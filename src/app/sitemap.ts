import type { MetadataRoute } from "next";
import { PAGES_UPDATED, absoluteUrl } from "@/config/site";
import { LEAGUES } from "@/content/leagues";
import { CHANNELS_AT, FOOTBALL_AT, TV_COUNTRIES } from "@/lib/tv";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, lastModified: string) => ({ url: absoluteUrl(path), lastModified });
  return [
    page("/", FOOTBALL_AT),
    page("/live", FOOTBALL_AT),
    page("/football", FOOTBALL_AT),
    ...LEAGUES.map((l) => page(`/league/${l.slug}`, FOOTBALL_AT)),
    page("/countries", CHANNELS_AT),
    ...TV_COUNTRIES.map((c) => page(`/country/${c.slug}`, CHANNELS_AT)),
    ...["/about", "/privacy", "/terms", "/copyright"].map((p) => page(p, PAGES_UPDATED)),
  ];
}
