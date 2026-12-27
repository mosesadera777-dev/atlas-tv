import type { TitleCard } from "./titles.ts";

/** src/data/watch.json: which title our whole films (by video) and series (by slug) are. The numbers are those of TMDB and Trakt. */
export interface WatchList {
  films: Record<string, { id: number; name: string; year?: number }>;
  series: Record<string, { id: number; season?: number }>;
}
/** A whole film on this site. */
export interface FilmHere {
  id: number;
  name: string;
  year?: number;
  video: string;
  /** Who shows it. */
  from: string;
  room: string;
  seconds: number;
}
/** A series, or one season of it, on this site. */
export interface SeriesHere {
  id: number;
  name: string;
  slug: string;
  season?: number;
  episodes: number;
  from: string;
}
/** /watch.json: everything that can be watched here and has a page with a poster. The most watched films first. */
export interface Here {
  films: FilmHere[];
  series: SeriesHere[];
}

/** Our own server knows the poster of every number. */
const posterOf = (kind: "movie" | "tv", id: number) => `/api/titles/picture/of/${kind}/${id}`;
export const filmCard = (f: FilmHere): TitleCard => ({ kind: "movie", id: f.id, title: f.name, ...(f.year && { date: String(f.year) }), poster: posterOf("movie", f.id), genres: [] });
/** One card for a series, however many of its seasons are here. */
export function seriesCards(list: SeriesHere[]): { card: TitleCard; episodes: number }[] {
  const all = new Map<number, { card: TitleCard; episodes: number }>();
  for (const s of list) {
    const known = all.get(s.id);
    if (known) known.episodes += s.episodes;
    else all.set(s.id, { card: { kind: "tv", id: s.id, title: s.season ? s.name.replace(/[\s:,-]+(season|series)\s+\d+$/i, "") : s.name, poster: posterOf("tv", s.id), genres: [] }, episodes: s.episodes });
  }
  return [...all.values()];
}
