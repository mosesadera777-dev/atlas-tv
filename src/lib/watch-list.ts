import watch from "@/data/watch.json";
import { getMaker } from "@/content/film-makers";
import { ownerName } from "@/content/owners";
import { getSeriesMaker } from "@/content/series-makers";
import { mostWatched } from "./cinema";
import { ALL_FILMS } from "./movies";
import { SERIES } from "./shows";
import type { FilmHere, Here, WatchList } from "./watch";

const LIST = watch as WatchList;
/** For pages while they are built. In the browser, use useHere(). */
export const HERE: Here = {
  films: mostWatched(ALL_FILMS).flatMap((f): FilmHere[] => {
    const t = LIST.films[f.id];
    return t ? [{ ...t, video: f.id, from: ownerName(f.by)!, room: getMaker(f.by)!.room!, seconds: f.seconds }] : [];
  }).filter((f, i, all) => all.findIndex((o) => o.id === f.id) === i),
  series: SERIES.flatMap((s) => {
    const t = LIST.series[s.slug];
    return t ? [{ ...t, name: s.name, slug: s.slug, episodes: s.episodes.length, from: getSeriesMaker(s.by)!.name }] : [];
  }).sort((a, b) => a.id - b.id || (b.season ?? 0) - (a.season ?? 0)),
};
