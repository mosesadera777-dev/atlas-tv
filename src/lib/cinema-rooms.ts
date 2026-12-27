import { ROOMS, getMaker } from "@/content/film-makers";
import classics from "@/data/classics.json";
import leftOut from "@/content/left-out-films.json";
import { isFilm, mixed, type Film } from "./cinema";

/** Taken off by hand, or by a rule that is newer than the list. */
const fits = (f: Film) => {
  const maker = getMaker(f.by);
  return maker !== undefined && maker.shows !== "trailers" && !(leftOut as string[]).includes(f.id) && isFilm(f.title, f.seconds, maker.shows);
};

export function byRoom(films: Film[]): Record<string, Film[]> {
  const groups = Map.groupBy(films.filter(fits), (f) => getMaker(f.by)?.room ?? "");
  return Object.fromEntries(ROOMS.map((r) => [r.slug, r.slug === "classics" ? (classics.films as Film[]) : mixed(groups.get(r.slug) ?? [])]));
}
