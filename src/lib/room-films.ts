import type { BoxOffice } from "./box-office";
import type { Film, LiveFilm } from "./cinema";
import { withBase } from "@/config/site";
import { hotRoom, type Demand } from "./demand";

export interface Trailers {
  films: Film[];
  live: LiveFilm[];
}
let trailers: Promise<Trailers> | undefined;
/** The newest trailers, or those that the page was built with. */
export const newestTrailers = (): Promise<Trailers> =>
  (trailers ??= fetch(withBase("/api/trailers"), { signal: AbortSignal.timeout(10_000) })
    .then((res) => (res.ok ? (res.json() as Promise<Trailers>) : Promise.reject(new Error(String(res.status)))))
    .catch(async () => (await import("@/data/trailers.json")).default as Trailers));

let rooms: Promise<Record<string, Film[]>> | undefined;
/** Every film, by room. Loaded only when somebody opens the cinema. */
export const allRooms = (): Promise<Record<string, Film[]>> =>
  (rooms ??= Promise.all([import("@/data/films.json"), import("./cinema-rooms")]).then(([films, { byRoom }]) => byRoom(films.default.films as Film[])));

let demand: Promise<Demand> | undefined;
/** What is new and much watched, or what was when the page was built. */
export const inDemand = (): Promise<Demand> =>
  (demand ??= fetch(withBase("/api/demand"), { signal: AbortSignal.timeout(10_000) })
    .then((res) => (res.ok ? (res.json() as Promise<Demand>) : Promise.reject(new Error(String(res.status)))))
    .catch(async () => (await import("@/data/demand.json")).default as Demand));

let boxOffice: Promise<BoxOffice> | undefined;
/** Films that most people look up now, or those of the last build. */
export const nowInCinemas = (): Promise<BoxOffice> =>
  (boxOffice ??= fetch(withBase("/api/box-office"), { signal: AbortSignal.timeout(10_000) })
    .then((res) => (res.ok ? (res.json() as Promise<BoxOffice>) : Promise.reject(new Error(String(res.status)))))
    .catch(async () => (await import("@/data/box-office.json")).default as BoxOffice));

/** What runs in a room, in the order of its programme, and when the programme began. */
export async function roomFilms(room: string): Promise<{ films: Film[]; start: number }> {
  if (room === "trailers") return { films: (await newestTrailers()).films.toSorted((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id)), start: 0 };
  if (room.startsWith("new-")) {
    const list = await inDemand();
    return { films: hotRoom(list, room), start: Date.parse(list.syncedAt) };
  }
  return { films: (await allRooms())[room] ?? [], start: 0 };
}
