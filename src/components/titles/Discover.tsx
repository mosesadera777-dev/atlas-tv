"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { isShow, type Genres, type Rows, type Source, type TitleCard } from "@/lib/titles";
import { formatMillions } from "@/lib/format";
import { useTitles } from "@/lib/use-titles";
import type { BoxOffice } from "@/lib/box-office";
import Tickets from "../Tickets";
import Credit from "./Credit";
import Poster, { POSTER_STRIP, PosterShape } from "./Poster";
import Results from "./Results";
import Trouble from "./Trouble";

const TABS = [
  ["", "All"],
  ["movies", "Movies"],
  ["tv", "TV shows"],
] as const;
const NOW = Number(process.env.BUILD_YEAR ?? 2026);
const YEARS = Array.from({ length: NOW - 1949 }, (_, i) => String(NOW - i));
const NAMES: Record<Source, Record<string, [string, string]>> = {
  trakt: {
    boxoffice: ["Box office", "The ten films that earned most in the cinemas of the United States last weekend."],
    trending: ["Movies trending now", "What members of Trakt watched most in the last 24 hours."],
    series: ["Series showing now", "What members of Trakt watched most in the last 24 hours."],
    today: ["Airing today", "Series with a new episode today."],
    upcoming: ["Most awaited movies", "The films to come that are on the most lists at Trakt."],
  },
  tmdb: {
    trending: ["Trending now", "What people look up most this week."],
    theaters: ["In theaters", "Films that are in cinemas now."],
    series: ["Series showing now", "What people look up most this week."],
    today: ["Airing today", "Series with a new episode today."],
    upcoming: ["Upcoming movies", "The next to come out, in order of date."],
  },
  tvmaze: {
    trending: ["Trending series", "The best-known series with new episodes this week."],
    today: ["Airing today", "Series with a new episode today."],
  },
};

function RowsView({ boxOffice }: { boxOffice: BoxOffice }) {
  const { data, trouble, again } = useTitles<Rows>("rows");
  if (trouble) return <Trouble kind={trouble} again={again} />;
  if (!data)
    return (
      <div role="status" className="space-y-14">
        <span className="sr-only">Loading</span>
        {[0, 1].map((n) => (
          <div key={n}>
            <div aria-hidden="true" className="mb-6 h-8 w-56 animate-pulse rounded-sm bg-sunken motion-reduce:animate-none" />
            <div className={POSTER_STRIP}>
              {Array.from({ length: 7 }, (_, i) => (
                <PosterShape key={i} />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  return (
    <div className="space-y-14">
      {data.rows.map((r) => {
        const [title, lead] = NAMES[r.from ?? data.source][r.id];
        return (
          <section key={r.id} aria-labelledby={r.id}>
            <h2 id={r.id} className="display text-3xl sm:text-4xl">
              {title}
            </h2>
            <p className="mb-5 mt-2 text-muted">
              {lead}
              {r.id === "today" && (
                <>
                  {" "}
                  <Link href="/series/new" className="link">
                    See the air schedule for the week
                  </Link>
                </>
              )}
            </p>
            <div className={POSTER_STRIP} tabIndex={0} role="group" aria-label={title}>
              {r.list.map((t, i) => (
                <Poster key={`${t.kind}${t.id}`} title={t} rank={r.id === "boxoffice" ? i + 1 : undefined} note={t.earned ? formatMillions(t.earned) : undefined} />
              ))}
            </div>
          </section>
        );
      })}
      {data.source === "tvmaze" && (
        <section aria-labelledby="cinema">
          <h2 id="cinema" className="display text-3xl sm:text-4xl">
            In cinemas
          </h2>
          <p className="mb-5 mt-2 text-muted">
            The new films that most people are looking up, with their trailers.{" "}
            <Link href="/box-office" className="link">
              See the whole list
            </Link>
          </p>
          <Tickets initial={boxOffice} short />
        </section>
      )}
    </div>
  );
}

/** Search, filters and rows. What somebody chose is in the address, so that going back from a title finds it again. */
export default function Discover({ boxOffice }: { boxOffice: BoxOffice }) {
  const params = useSearchParams();
  const get = (name: string) => params.get(name) ?? "";
  const [text, setText] = useState(get("q"));
  const source = useTitles<{ source: Source }>("source").data?.source;
  const full = source === "tmdb" || source === "trakt";
  const genres = useTitles<Genres>(full ? "genres" : null).data;

  const set = (changes: Record<string, string>) => {
    // Not from "params": two quick changes would undo each other.
    const now = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(changes)) {
      if (v) now.set(k, v);
      else now.delete(k);
    }
    window.history.replaceState(null, "", `${window.location.pathname}${now.size ? `?${now}` : ""}`);
  };
  useEffect(() => {
    const words = text.trim();
    if (words === (new URLSearchParams(window.location.search).get("q") ?? "")) return;
    const wait = setTimeout(() => set({ q: words, person: "", actor: "", name: "" }), 350);
    return () => clearTimeout(wait);
  }, [text]);

  const q = get("q");
  const tab = get("tab");
  const genre = get("genre");
  const year = get("year");
  const sort = get("sort");
  const person = /^\d+$/.test(get("person")) ? `person/${get("person")}` : /^\d+$/.test(get("actor")) ? `actor/${get("actor")}` : "";
  const names = [...new Set([...(tab === "tv" ? [] : (genres?.movie ?? [])), ...(tab === "movies" ? [] : (genres?.tv ?? []))].map((g) => g.name))].sort();
  const fits = (t: TitleCard) => (tab === "" || isShow(t) === (tab === "tv")) && (!genre || t.genres.includes(genre)) && (!year || t.date?.startsWith(year) === true);

  let path = "";
  if (person) path = person;
  else if (q.length >= 2) path = `search?q=${encodeURIComponent(q)}`;
  else if (full && (tab || genre || year || sort)) {
    const ask = new URLSearchParams();
    for (const kind of ["movie", "tv"] as const) {
      if (tab && (tab === "tv") !== (kind === "tv")) continue;
      const id = genre ? genres?.[kind].find((g) => g.name === genre)?.id : "any";
      if (id) ask.set(kind, String(id));
    }
    if (year) ask.set("year", year);
    if (sort) ask.set("sort", sort);
    path = ask.has("movie") || ask.has("tv") ? `browse?${ask}` : "";
  }
  const clear = () => {
    setText("");
    set({ q: "", tab: "", genre: "", year: "", sort: "", person: "", actor: "", name: "" });
  };

  return (
    <>
      <search className="mb-10 block space-y-3">
        <label className="relative block">
          <span className="sr-only">{full ? "Movie, TV show or actor" : "TV show or actor"}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={full ? "Movie, TV show or actor" : "TV show or actor"} maxLength={80} autoComplete="off" className="field min-h-13 pl-11 text-lg" />
        </label>
        {full && (
          <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
            <div role="group" aria-label="Kind" className="flex gap-1.5 max-sm:col-span-2">
              {TABS.map(([value, label]) => (
                <button key={value} type="button" aria-pressed={tab === value} onClick={() => set({ tab: value, genre: "" })} className={`key ${tab === value ? "key-on" : ""}`}>
                  {label}
                </button>
              ))}
            </div>
            <select value={genre} onChange={(e) => set({ genre: e.target.value })} aria-label="Genre" className="field sm:w-auto">
              <option value="">Every genre</option>
              {names.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
            <select value={year} onChange={(e) => set({ year: e.target.value })} aria-label="Year" className="field sm:w-auto">
              <option value="">Any year</option>
              {YEARS.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            {source === "tmdb" && !q && !person && (
              <select value={sort} onChange={(e) => set({ sort: e.target.value })} aria-label="Order" className="field max-sm:col-span-2 sm:w-auto">
                <option value="">Most popular first</option>
                <option value="newest">Newest first</option>
                <option value="rating">Best rated first</option>
                <option value="a-z">Title, A to Z</option>
              </select>
            )}
          </div>
        )}
      </search>
      {path ? (
        <section aria-labelledby="found">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 id="found" className="display min-w-0 break-words text-2xl sm:text-3xl">
              {person ? `With ${get("name") || "this actor"}` : q ? `Results for “${q}”` : `${genre || (tab === "movies" ? "Movies" : tab === "tv" ? "TV shows" : "Movies and TV shows")}${year ? `, ${year}` : ""}`}
            </h2>
            <button type="button" onClick={clear} className="key">
              <X className="size-4" aria-hidden="true" /> Clear
            </button>
          </div>
          <Results key={path} path={path} fits={person || q ? fits : undefined} />
        </section>
      ) : (
        <RowsView boxOffice={boxOffice} />
      )}
      <Credit />
    </>
  );
}
