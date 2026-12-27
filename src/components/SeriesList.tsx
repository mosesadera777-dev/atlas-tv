"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { SERIES_FROM, getSeriesMaker } from "@/content/series-makers";
import { arrange, inYears, letterOf, type Order } from "@/lib/arrange";
import { count } from "@/lib/format";
import { isClosed } from "@/lib/series";
import { allSeries, type SeriesCardData } from "@/lib/series-cards";
import { useStations } from "@/lib/use-stations";
import Arrange from "./Arrange";
import SeriesCard from "./SeriesCard";

const seriesYear = (s: SeriesCardData) => Number(s.at.slice(0, 4));
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Search over all series, without those that YouTube does not show in the visitor's country. */
export default function SeriesList({ initial, total, page = 12, search = true }: { initial: SeriesCardData[]; total: number; page?: number; search?: boolean }) {
  const [all, setAll] = useState<SeriesCardData[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [order, setOrder] = useState<Order>("");
  const [year, setYear] = useState("");
  const [letter, setLetter] = useState("");
  const [shown, setShown] = useState(page);
  const again = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setShown(page);
  };
  const country = useStations()?.country ?? "";
  useEffect(() => {
    if (!search) return;
    allSeries().then(setAll, () => setFailed(true));
  }, [search]);

  const list = useMemo(() => {
    const words = plain(query).split(/\s+/).filter(Boolean);
    return arrange(all ?? initial, order, (s) => s.name, seriesYear).filter((s) => {
      const maker = getSeriesMaker(s.by);
      if (isClosed(s, country) || (from && maker?.from !== from)) return false;
      if (year && !inYears(seriesYear(s), year)) return false;
      if (letter && letterOf(s.name) !== letter) return false;
      const text = plain(`${s.name} ${maker?.name}`);
      return words.every((w) => text.includes(w));
    });
  }, [all, initial, query, from, country, order, year, letter]);
  const has = useMemo(() => (all ? new Set(all.filter((s) => !isClosed(s, country)).map((s) => letterOf(s.name))) : undefined), [all, country]);
  const parts = SERIES_FROM.filter((f) => (all ?? initial).some((s) => getSeriesMaker(s.by)?.from === f.slug));

  return (
    <div>
      {search && (
        <>
          <search className="mb-5 grid gap-2 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <label className="relative block">
              <span className="sr-only">Series or channel</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShown(page);
                }}
                placeholder="Series or channel"
                className="field pl-9"
              />
            </label>
            <select
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setShown(page);
              }}
              aria-label="Where it comes from"
              className="field"
            >
              <option value="">From everywhere</option>
              {parts.map((f) => (
                <option key={f.slug} value={f.slug}>
                  {f.name}
                </option>
              ))}
            </select>
          </search>
          <Arrange order={order} onOrder={again(setOrder)} year={year} onYear={again(setYear)} letter={letter} onLetter={again(setLetter)} yearLabel="Year of the newest episode" has={has} />
          {(query || from || order || year || letter) && all && (
            <p role="status" className="mb-4 text-sm text-muted">
              {list.length} of {count(all.length, "show")}
            </p>
          )}
          {failed && <p className="mb-4 text-sm text-muted">Only the first series are here, because the whole list did not load. Reload the page to try again.</p>}
        </>
      )}
      {list.length === 0 ? (
        <p className="panel p-6 text-muted">Nothing matches. Try another word.</p>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[30rem]:grid-cols-2 lg:grid-cols-3">
          {list.slice(0, shown).map((s) => (
            <SeriesCard key={s.slug} series={s} />
          ))}
        </div>
      )}
      {search && shown < (all ? list.length : total) && !failed && (
        <button type="button" className="key mt-5 min-h-11 max-sm:w-full" onClick={() => setShown((n) => n + 24)}>
          Show more
        </button>
      )}
    </div>
  );
}
