"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { ROOMS, getMaker } from "@/content/film-makers";
import { arrange, inYears, letterOf, type Order } from "@/lib/arrange";
import { mostWatched, shortTitle, type Film } from "@/lib/cinema";
import { filmYear } from "@/lib/film-year";
import { count } from "@/lib/format";
import { allRooms, newestTrailers } from "@/lib/room-films";
import { usePlayer } from "@/store/player";
import Arrange from "./Arrange";
import FilmCard from "./FilmCard";

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const newestFirst = (films: Film[]) => films.toSorted((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
const LENGTHS = [
  { value: "", label: "Any length" },
  { value: "short", label: "Under 90 minutes" },
  { value: "long", label: "90 minutes or more" },
];

/** Search over films or trailers. `initial` is rendered on the server; the rest is loaded when somebody asks for more. */
export default function FilmList({ initial, total, what, room = "", page = 12 }: { initial: Film[]; total: number; what: "films" | "trailers"; room?: string; page?: number }) {
  const [all, setAll] = useState<Film[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState(room);
  const [length, setLength] = useState("");
  const [by, setBy] = useState("");
  const [order, setOrder] = useState<Order>("");
  const [year, setYear] = useState("");
  const [letter, setLetter] = useState("");
  const [shown, setShown] = useState(page);
  const refused = usePlayer((s) => s.refused);
  const changed = query !== "" || place !== room || length !== "" || by !== "" || order !== "" || year !== "" || letter !== "";
  const needsAll = what === "trailers" || changed || shown > initial.length;

  const fetchAll = () => {
    setFailed(false);
    const list = what === "trailers" ? newestTrailers().then((t) => t.films) : allRooms().then((r) => Object.values(r).flat());
    list.then((films) => setAll((what === "films" ? mostWatched(films) : newestFirst(films))), () => setFailed(true));
  };
  useEffect(() => {
    if (!needsAll || all) return;
    const list = what === "trailers" ? newestTrailers().then((t) => t.films) : allRooms().then((r) => Object.values(r).flat());
    list.then((films) => setAll((what === "films" ? mostWatched(films) : newestFirst(films))), () => setFailed(true));
  }, [needsAll, all, what]);

  const found = useMemo(() => {
    if (!all) return initial;
    const words = plain(query).split(/\s+/).filter(Boolean);
    const list = arrange(order === "new" ? newestFirst(all) : all, order, (f) => shortTitle(f.title), filmYear).filter((f) => {
      const maker = getMaker(f.by);
      if (!room && ROOMS.some((r) => r.trial && r.slug === maker?.room)) return false;
      if (place && maker?.room !== place) return false;
      if (by && f.by !== by) return false;
      if (year && !inYears(filmYear(f), year)) return false;
      if (letter && letterOf(shortTitle(f.title)) !== letter) return false;
      if (length && f.seconds >= 5400 !== (length === "long")) return false;
      const text = plain(`${f.title} ${maker?.name}`);
      return words.every((w) => text.includes(w));
    });
    if (what === "trailers" || changed) return list;
    const front = new Set(initial.map((f) => f.id));
    return [...initial, ...list.filter((f) => !front.has(f.id))];
  }, [all, initial, query, room, place, by, length, order, year, letter, what, changed]);
  const list = found.filter((f) => !refused.includes(f.id));
  const makers = useMemo(() => [...new Set((all ?? initial).map((f) => f.by))].flatMap((slug) => getMaker(slug) ?? []).sort((a, b) => a.name.localeCompare(b.name)), [all, initial]);
  const has = useMemo(() => (all ? new Set(all.filter((f) => !place || getMaker(f.by)?.room === place).map((f) => letterOf(shortTitle(f.title)))) : undefined), [all, place]);
  const waiting = needsAll && !all && !failed && what === "films";
  const inAll = all ? list.length : total;
  const again = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setShown(page);
  };

  return (
    <div>
      <search className="mb-5 grid gap-2 sm:grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,1fr))]">
        <label className="relative block">
          <span className="sr-only">{what === "films" ? "Film or actor" : "Film or studio"}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => again(setQuery)(e.target.value)} placeholder={what === "films" ? "Film or actor" : "Film or studio"} className="field pl-9" />
        </label>
        {what === "films" ? (
          <>
            {!room && (
              <select value={place} onChange={(e) => again(setPlace)(e.target.value)} aria-label="Kind of film" className="field">
                <option value="">Every kind</option>
                {ROOMS.filter((r) => r.slug !== "trailers" && !r.trial).map((r) => (
                  <option key={r.slug} value={r.slug}>
                    {r.name}
                  </option>
                ))}
              </select>
            )}
            {room !== "shorts" && (
              <select value={length} onChange={(e) => again(setLength)(e.target.value)} aria-label="Length" className="field">
                {LENGTHS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            )}
          </>
        ) : (
          <select value={by} onChange={(e) => again(setBy)(e.target.value)} aria-label="Studio" className="field">
            <option value="">Every studio</option>
            {makers.map((m) => (
              <option key={m.slug} value={m.slug}>
                {m.name}
              </option>
            ))}
          </select>
        )}
      </search>
      {what === "films" && <Arrange order={order} onOrder={again(setOrder)} year={year} onYear={again(setYear)} letter={letter} onLetter={again(setLetter)} yearLabel="Year of the film" has={has} watched />}
      {changed && all && (
        <p role="status" className="mb-4 text-sm text-muted">
          {count(list.length, what === "films" ? "film" : "trailer")}
          {what === "films" && (year ? ". Many owners do not give the year of a film, and those are not among them." : order.startsWith("year") && ". Many owners do not give the year of a film. Those come last.")}
        </p>
      )}
      {failed ? (
        <div className="panel p-6">
          <p className="font-semibold">The list did not load</p>
          <p className="mt-1 text-muted">Check your connection, then try again.</p>
          <button type="button" onClick={fetchAll} className="key mt-4">
            <RefreshCw className="size-4" aria-hidden="true" /> Try again
          </button>
        </div>
      ) : list.length === 0 ? (
        <p className="panel p-6 text-muted">Nothing matches. Try another word.</p>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[30rem]:grid-cols-2 lg:grid-cols-3" aria-busy={waiting}>
          {list.slice(0, shown).map((f) => (
            <FilmCard key={f.id} film={f} />
          ))}
        </div>
      )}
      {shown < inAll && !failed && (
        <button type="button" className="key mt-5 min-h-11 max-sm:w-full" onClick={() => setShown((n) => n + 24)}>
          Show more
        </button>
      )}
    </div>
  );
}
