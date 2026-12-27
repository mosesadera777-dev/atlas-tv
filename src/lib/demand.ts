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
/** "Dear Uge: Beki Boyfie (Full Episode 130)" */
const IN_BRACKETS = /^([^:|]+):[^|]*\(Full Episode/i;
/** "NEW! Mann Sundar | 26 Dec 2026 | Full Episode 1830 | Full HD" becomes "Mann Sundar" */
export function showName(title: string): string {
  const before = IN_BRACKETS.exec(title);
  if (before) return before[1].trim();
  const clean = title.replace(/^\s*(new|latest|full episode)\s*[!:|]+\s*/i, "").replace(/[[【][^\]】]*[\]】]|\*\*[^*]*\*\*/g, " ");
  for (const part of clean.split(/\s*[|｜]\s*/)) {
    const name = part.replace(EPISODE, "").replace(/\s+/g, " ").replace(/^[\s/\-–—:,.#]+|[\s/\-–—:,.]+$/g, "");
    if (name.replace(/[^\p{L}]/gu, "").length > 1 && !/^(full|watch|official|\d+ \w+ \d{4})/i.test(name)) return name;
  }
  return "";
}
/** Owners that begin a title with what happens in the episode, and where they put the name of the show. */
const NAME_IN: Record<string, RegExp> = {
  "zee-tv": /-\s*([^-|]+?)\s*-\s*Full Episode/i,
  "sony-sab": /\|\s*([^|]+?)\s*(?:\|\s*Ep\s*\d+\s*)?\|\s*Full Episode/i,
  "shemaroo-tv": /\|\s*([^|]+?)\s*\|?\s*Full Episode/i,
  "kanal-7": /\|\s*([^|]+?)\s+\d+\.\s*Bölüm/i,
  "star-tv": /\|\s*([^|]+?)\s+\d+\.\s*Bölüm/i,
  rcn: /\|\s*([^|]+?)\s*$/,
  "porta-dos-fundos": /\|\s*([^|#]+?)\s*#\d/,
  nosey: /\|\s*([^|]+?)\s*(?:S\d+|-)/i,
  youku: /【([^】]+)】/,
};
/** A whole, numbered episode: what to call it, or nothing. */
export function newEpisode(title: string, seconds: number, by = ""): { show: string; n: number } | null {
  const n = episodeNumber(title);
  const show = NAME_IN[by]?.exec(title)?.[1] ?? showName(title);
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
/** The room with the most wanted first. Fewer than three would come round again too soon. */
export const openHotRooms = (demand: Demand): Room[] =>
  HOT_ROOMS.map((room) => ({ room, list: hotRoom(demand, room.slug) }))
    .filter((r) => r.list.length >= 3)
    .map(({ room, list }) => ({ room, heat: heat(list[0].views, list[0].at, Date.parse(demand.syncedAt)) }))
    .sort((a, b) => b.heat - a.heat)
    .map((r) => r.room);
