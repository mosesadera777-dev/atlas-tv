import { withBase } from "@/config/site";
import type { Series } from "./series";

/** A series without its episodes, for lists. */
export interface SeriesCardData extends Omit<Series, "episodes"> {
  count: number;
  /** The video whose picture stands for the series. */
  image: string;
}
export const toCard = ({ episodes, ...rest }: Series): SeriesCardData => ({ ...rest, count: episodes.length, image: episodes[0].id });

let asked: Promise<SeriesCardData[]> | undefined;
export const allSeries = (): Promise<SeriesCardData[]> =>
  (asked ??= fetch(withBase("/series.json"))
    .then((res) => (res.ok ? (res.json() as Promise<SeriesCardData[]>) : Promise.reject(new Error(String(res.status)))))
    .catch((error) => {
      asked = undefined; // ask again next time
      throw error;
    }));
