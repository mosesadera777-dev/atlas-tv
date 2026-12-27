import type { Film, LiveFilm } from "./cinema";
import { absoluteUrl } from "@/config/site";

export interface Trailers {
  films: Film[];
  live: LiveFilm[];
}
let trailers: Promise<Trailers> | undefined;
/** The newest trailers, or those that the page was built with. */
export const newestTrailers = (): Promise<Trailers> =>
  (trailers ??= fetch(new URL(absoluteUrl("/api/trailers")).pathname, { signal: AbortSignal.timeout(10_000) })
    .then((res) => (res.ok ? (res.json() as Promise<Trailers>) : Promise.reject(new Error(String(res.status)))))
    .catch(async () => (await import("@/data/trailers.json")).default as Trailers));

let rooms: Promise<Record<string, Film[]>> | undefined;
/** Every film, by room. Loaded only when somebody opens the cinema. */
export const allRooms = (): Promise<Record<string, Film[]>> =>
  (rooms ??= Promise.all([import("@/data/films.json"), import("./cinema-rooms")]).then(([films, { byRoom }]) => byRoom(films.default.films as Film[])));

/** What runs in a room, in the order of its programme. */
export async function roomFilms(room: string): Promise<Film[]> {
  if (room === "trailers") return (await newestTrailers()).films.toSorted((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
  return (await allRooms())[room] ?? [];
}
