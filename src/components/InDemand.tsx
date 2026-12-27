"use client";

import { useEffect, useState } from "react";
import { openHotRooms, type Demand, type Hot } from "@/lib/demand";
import { inDemand } from "@/lib/room-films";
import { isClosed } from "@/lib/series";
import { useStations } from "@/lib/use-stations";
import FilmCard from "./FilmCard";
import LiveFilms from "./LiveFilms";
import RoomCard from "./RoomCard";

const GRID = "grid grid-cols-[minmax(0,1fr)] gap-4 min-[30rem]:grid-cols-2 lg:grid-cols-3";

function Part({ id, title, lead, list }: { id: string; title: string; lead: string; list: Hot[] }) {
  const [shown, setShown] = useState(12);
  if (list.length === 0) return null;
  return (
    <section aria-labelledby={id} className="mt-16">
      <h2 id={id} className="display text-3xl sm:text-4xl">
        {title}
      </h2>
      <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">{lead}</p>
      <div className={GRID}>
        {list.slice(0, shown).map((f) => (
          <FilmCard key={f.id} film={f} />
        ))}
      </div>
      {list.length > shown && (
        <button type="button" className="key mt-5 min-h-11 max-sm:w-full" onClick={() => setShown((n) => n + 24)}>
          Show more
        </button>
      )}
    </section>
  );
}

/** What is new and much watched, without what is closed in the visitor's country. `short` is for the home page. */
export default function InDemand({ initial, short = false }: { initial: Demand; short?: boolean }) {
  const [demand, setDemand] = useState(initial);
  const country = useStations()?.country ?? "";
  useEffect(() => {
    let here = true;
    void inDemand().then((d) => here && setDemand(d));
    return () => {
      here = false;
    };
  }, []);
  const here = <T extends Pick<Hot, "not" | "only">>(list: T[]) => list.filter((v) => !isClosed(v, country));
  const episodes = here(demand.episodes);
  const films = here(demand.films);
  if (short)
    return (
      <div className={GRID}>
        {[0, 1, 2].flatMap((i) => [episodes[i], films[i]]).filter(Boolean).map((f) => (
          <FilmCard key={f.id} film={f} />
        ))}
      </div>
    );
  const live = here(demand.live);
  return (
    <>
      <section aria-labelledby="running">
        <h2 id="running" className="display text-3xl sm:text-4xl">
          Running now
        </h2>
        <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">Rooms that play the newest episodes and movies one after another, day and night.</p>
        <div className={GRID}>
          {openHotRooms(demand).map((r) => (
            <RoomCard key={r.slug} room={r} />
          ))}
        </div>
        <LiveFilms initial={live} fixed key={live.map((l) => l.id).join()} />
      </section>
      <Part id="episodes" title="New episodes" lead="The newest whole episode of each show, from its own channel. What most people watch comes first." list={episodes} />
      <Part id="films" title="New movies" lead="Whole movies that their owners put up in the last weeks." list={films} />
      <Part id="trailers" title="Coming to cinemas and streaming" lead="These big titles are not free anywhere yet, so here are their trailers." list={here(demand.trailers)} />
    </>
  );
}
