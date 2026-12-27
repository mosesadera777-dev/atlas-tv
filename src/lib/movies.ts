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
/** Rooms with a page. One on trial has a page that nothing links to. */
export const ROOM_PAGES = ROOMS.filter((r) => FILMS_IN[r.slug].length >= 5);
export const OPEN_ROOMS = ROOM_PAGES.filter((r) => !r.trial);
export const ALL_FILMS = OPEN_ROOMS.flatMap((r) => FILMS_IN[r.slug]);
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
