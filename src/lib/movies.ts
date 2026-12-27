import films from "@/data/films.json";
import trailers from "@/data/trailers.json";
import { ROOMS } from "@/content/film-makers";
import type { Film } from "./cinema";
import { byRoom } from "./cinema-rooms";

/** For pages while they are built. In the browser, use room-films.ts, which loads the list only when needed. */
export const FILMS_AT = films.syncedAt;
export const TRAILERS_AT = trailers.syncedAt;
export const TRAILERS = (trailers.films as Film[]).toSorted((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
export const FILMS_IN = byRoom(films.films as Film[]);
export const ALL_FILMS = Object.values(FILMS_IN).flat();
export const OPEN_ROOMS = ROOMS.filter((r) => FILMS_IN[r.slug].length >= 5);
/** The newest of every owner first, so that one busy channel does not fill the page. */
export const newest = (list: Film[]): Film[] => {
  const place = new Map<string, number>();
  return list
    .toSorted((a, b) => b.at.localeCompare(a.at))
    .map((film) => {
      const n = place.get(film.by) ?? 0;
      place.set(film.by, n + 1);
      return { film, n };
    })
    .sort((a, b) => a.n - b.n)
    .map((x) => x.film);
};
