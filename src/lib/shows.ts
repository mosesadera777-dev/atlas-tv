import data from "@/data/series.json";
import dailymotion from "@/data/dailymotion.json";
import guide from "@/data/new-episodes.json";
import leftOut from "@/content/left-out-series.json";
import names from "@/content/series-names.json";
import { getSeriesMaker } from "@/content/series-makers";
import boxOffice from "@/data/box-office.json";
import type { BoxOffice } from "./box-office";
import demand from "@/data/demand.json";
import type { Demand } from "./demand";
import { DAILYMOTION_PLAYER } from "./dailymotion";
import type { Guide } from "./new-episodes";
import { plainName, type Series } from "./series";
import { toCard } from "./series-cards";

/** For pages while they are built. */
export const SERIES_AT = data.syncedAt;
const taken = new Set((data.series as Series[]).map((s) => s.slug));
export const SERIES = [...(data.series as Series[]), ...(DAILYMOTION_PLAYER ? (dailymotion.series as Series[]).filter((s) => !taken.has(s.slug)) : [])].filter(
  (s) => getSeriesMaker(s.by) && !(leftOut as string[]).includes(s.slug)
).map((s) => ({ ...s, name: (names as Record<string, string>)[s.slug] ?? plainName(s.name) }));
export const GUIDE = guide as Guide;
export const EPISODES = SERIES.reduce((n, s) => n + s.episodes.length, 0);

/** The newest series of every owner first, so that one busy channel does not fill the page. */
const place = new Map<string, number>();
export const CARDS = SERIES.toSorted((a, b) => b.at.localeCompare(a.at) || a.slug.localeCompare(b.slug))
  .map((s) => {
    const n = place.get(s.by) ?? 0;
    place.set(s.by, n + 1);
    return { card: toCard(s), n };
  })
  .sort((a, b) => a.n - b.n)
  .map((x) => x.card);
export const DEMAND = demand as Demand;
export const BOX_OFFICE = boxOffice as BoxOffice;
