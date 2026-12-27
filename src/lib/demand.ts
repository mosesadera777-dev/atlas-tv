import { ROOMS, getMaker, type Room } from "../content/film-makers.ts";
import { SERIES_FROM, getSeriesMaker } from "../content/series-makers.ts";
import type { Film, LiveFilm } from "./cinema.ts";
import { episodeNumber, isAround } from "./series.ts";

/** A new film, episode or trailer, with how often it was watched. */
export interface Hot extends Film {
  views: number;
  /** Country codes: closed there, or open only there. */
  not?: string[];
  only?: string[];
}
export interface Demand {
  syncedAt: string;
  episodes: Hot[];
  films: Hot[];
  trailers: Hot[];
  /** On the air around the clock. */
  live: (LiveFilm & Pick<Hot, "not" | "only">)[];
}

const DAY = 86_400_000;
/** Views for each day since it was posted. The first day counts whole, or everything new would win. */
export const heat = (views: number, at: string, now: number) => views / (Math.max(0, now - Date.parse(at)) / DAY + 1);

const EPISODE = /[\s,|(–-]*\b(?:full |new |last |mega )*(?:episode|episodio|épisode|ep|epi|e|cap[ií]tulo|bölüm)\s*[.:#-]?\s*\d+.*$|[\s,|(–-]*\d+\s*\.?\s*(?:bölüm|серия|회).*$|\s*(?:الحلقة|第)\s*\d+.*$/iu;
/** "NEW! Mann Sundar | 26 Dec 2026 | Full Episode 1830 | Full HD" becomes "Mann Sundar" */
export function showName(title: string): string {
  const clean = title.replace(/^\s*(new|latest|full episode)\s*[!:|]+\s*/i, "").replace(/[[【][^\]】]*[\]】]|\*\*[^*]*\*\*/g, " ");
  for (const part of clean.split(/\s*[|｜]\s*/)) {
    const name = part.replace(EPISODE, "").replace(/\s+/g, " ").replace(/^[\s\-–—:,.#]+|[\s\-–—:,.]+$/g, "");
    if (name.replace(/[^\p{L}]/gu, "").length > 1 && !/^(full|watch|official|\d+ \w+ \d{4})/i.test(name)) return name;
  }
  return "";
}
/** A whole, numbered episode: what to call it, or nothing. */
export function newEpisode(title: string, seconds: number): { show: string; n: number } | null {
  const n = episodeNumber(title);
  const show = showName(title);
  return n && show && seconds >= 900 && seconds <= 3 * 3600 && !isAround(title) ? { show, n } : null;
}

/** The most wanted first, but no owner more than `each` times. */
export function mostWanted<T extends Hot>(list: T[], each: number, most: number, now: number): T[] {
  const count = new Map<string, number>();
  return list
    .toSorted((a, b) => heat(b.views, b.at, now) - heat(a.views, a.at, now))
    .filter((v) => {
      const n = (count.get(v.by) ?? 0) + 1;
      count.set(v.by, n);
      return n <= each;
    })
    .slice(0, most);
}

/** Rooms that run the newest. In a room everybody sees the same, so only what is open everywhere can run there. */
export const HOT_ROOMS: Room[] = [
  ...SERIES_FROM.filter((f) => f.slug !== "kids").map((f) => ({ slug: `new-series-${f.slug}`, name: `New series: ${f.name}`, lead: "" })),
  ...ROOMS.filter((r) => r.slug !== "trailers" && r.slug !== "shorts").map((r) => ({ slug: `new-movies-${r.slug}`, name: `New movies: ${r.name}`, lead: "" })),
];
export function hotRoom(demand: Demand, room: string): Hot[] {
  const [, what, ...rest] = room.split("-");
  const place = rest.join("-");
  const list = what === "series" ? demand.episodes.filter((e) => getSeriesMaker(e.by)?.from === place) : demand.films.filter((f) => getMaker(f.by)?.room === place);
  return list.filter((v) => !v.not && !v.only);
}
/** Fewer than three would come round again too soon. */
export const openHotRooms = (demand: Demand) => HOT_ROOMS.filter((r) => hotRoom(demand, r.slug).length >= 3);
