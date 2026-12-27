import type { MetadataRoute } from "next";
import { PAGES_UPDATED, absoluteUrl } from "@/config/site";
import { LEAGUES } from "@/content/leagues";
import { KINDS } from "@/lib/kinds";
import predictor from "@/data/predictor.json";
import { PREDICTOR_LEAGUES, predictorPath } from "@/content/predictor";
import { FILMS_AT, OPEN_ROOMS, TRAILERS_AT } from "@/lib/movies";
import { BOX_OFFICE, DEMAND, GUIDE, SERIES, SERIES_AT } from "@/lib/shows";
import { CHANNELS_AT, FOOTBALL_AT, TV_COUNTRIES } from "@/lib/tv";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, lastModified: string) => ({ url: absoluteUrl(path), lastModified });
  return [
    page("/", FOOTBALL_AT),
    page("/live", FOOTBALL_AT),
    page("/football", FOOTBALL_AT),
    ...LEAGUES.map((l) => page(`/league/${l.slug}`, FOOTBALL_AT)),
    ...[...PREDICTOR_LEAGUES.map((l) => predictorPath(l.slug)), "/predictor/slips", "/predictor/jackpot", "/predictor/method"].map((p) => page(p, predictor.syncedAt)),
    page("/movies", FILMS_AT),
    ...OPEN_ROOMS.map((r) => page(`/movies/${r.slug}`, FILMS_AT)),
    page("/new", DEMAND.syncedAt),
    page("/discover", GUIDE.syncedAt),
    page("/streaming", GUIDE.syncedAt),
    page("/free", GUIDE.syncedAt),
    page("/box-office", BOX_OFFICE.syncedAt),
    page("/series", SERIES_AT),
    page("/series/new", GUIDE.syncedAt),
    ...SERIES.map((s) => page(`/series/${s.slug}`, s.at)),
    page("/trailers", TRAILERS_AT),
    page("/channels", CHANNELS_AT),
    ...KINDS.map((k) => page(`/kind/${k.slug}`, CHANNELS_AT)),
    page("/countries", CHANNELS_AT),
    ...TV_COUNTRIES.map((c) => page(`/country/${c.slug}`, CHANNELS_AT)),
    ...["/about", "/privacy", "/terms", "/copyright"].map((p) => page(p, PAGES_UPDATED)),
  ];
}
