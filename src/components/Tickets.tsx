"use client";

import { useEffect, useState } from "react";
import { Film, Play } from "lucide-react";
import { arrange, type Order } from "@/lib/arrange";
import { wikiUrl, type BoxOffice, type Ticket } from "@/lib/box-office";
import { pictureOf } from "@/lib/dailymotion";
import { formatDate, formatNumber } from "@/lib/format";
import { nowInCinemas } from "@/lib/room-films";
import { play, usePlayer } from "@/store/player";

export const GRID = "grid grid-cols-[minmax(0,1fr)] gap-4 min-[30rem]:grid-cols-2 lg:grid-cols-3";

/** Plays a trailer in the player of the site. Where there is none, or YouTube refuses it, a plain tile. */
export function TrailerButton({ id, title, kind, from = "" }: { id?: string; title: string; kind: "Trailer" | "Preview"; from?: string }) {
  const refused = usePlayer((s) => !!id && s.refused.includes(id));
  if (!id || refused)
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 bg-sunken text-sm text-muted">
        <Film className="size-6" aria-hidden="true" />
        {id ? "This trailer cannot be played here" : "No official trailer found"}
      </div>
    );
  return (
    <button
      type="button"
      onClick={() => play({ kind: "video", id, name: `${title}: ${kind.toLowerCase()}`, league: "", from })}
      className="group relative block aspect-video w-full overflow-hidden bg-sunken text-left"
      aria-label={`Play the ${kind.toLowerCase()} of ${title}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={pictureOf(id)} alt="" width={320} height={180} loading="lazy" className="size-full object-cover" />
      <span className="absolute bottom-2 left-2 flex size-10 items-center justify-center rounded-full bg-needle text-on-needle transition-transform group-hover:scale-110">
        <Play className="size-4 translate-x-px" fill="currentColor" aria-hidden="true" />
      </span>
      <span className="absolute bottom-2 right-2 rounded-sm bg-[#0d1014] px-2 py-1 text-xs font-semibold text-white">{kind}</span>
    </button>
  );
}

/** `place` only where the order means something. */
export function Card({ film, place, day }: { film: Ticket; place?: number; day: string }) {
  const active = usePlayer((s) => !!film.trailer && s.current?.id === film.trailer);
  const refused = usePlayer((s) => !!film.trailer && s.refused.includes(film.trailer));
  return (
    <article className={`panel flex min-w-0 flex-col overflow-hidden ${active ? "border-needle" : ""}`}>
      <TrailerButton id={film.trailer} title={film.title} kind={film.clip ? "Preview" : "Trailer"} from={film.from} />
      <div className="flex flex-1 gap-3 p-3">
        {place && (
          <p className="display min-w-8 text-3xl leading-none" aria-label={`Number ${place}`}>
            {place}
          </p>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h3 className="font-semibold leading-snug">{film.title}</h3>
          <p className="text-sm text-muted">
            {!film.vague && (film.date > day ? "Comes " : "First shown ")}
            <time dateTime={film.vague ? film.date.slice(0, 4) : film.date}>{film.vague ? film.date.slice(0, 4) : formatDate(film.date)}</time>
            {film.from && !refused && `, video from ${film.from}`}
          </p>
          <p className="mt-auto flex flex-wrap gap-x-4 text-sm">
            <a href={wikiUrl(film)} target="_blank" rel="noopener" className="link">
              About the {film.series ? "series" : "film"}
            </a>
            {film.netflix && (
              <a href={`https://www.netflix.com/title/${film.netflix}`} target="_blank" rel="noopener" className="link">
                On Netflix (paid)
              </a>
            )}
          </p>
        </div>
      </div>
    </article>
  );
}

/** Films in cinemas or new on streaming, those that most people look up first. `short` is for the home page. */
export default function Tickets({ initial, short = false }: { initial: BoxOffice; short?: boolean }) {
  const [list, setList] = useState(initial);
  const [order, setOrder] = useState<Order>("");
  const [shown, setShown] = useState(12);
  useEffect(() => {
    let here = true;
    void nowInCinemas().then((l) => here && setList(l));
    return () => {
      here = false;
    };
  }, []);
  const day = list.syncedAt.slice(0, 10);
  const places = new Map(list.films.map((f, i) => [f, i + 1]));
  const films = arrange(
    list.films,
    order,
    (f) => f.title,
    (f) => Date.parse(f.date),
  );
  return (
    <>
      {!short && (
        <select value={order} onChange={(e) => setOrder(e.target.value as Order)} aria-label="Order" className="field mb-5 sm:max-w-xs">
          <option value="">Most looked up first</option>
          <option value="year-down">Newest first</option>
          <option value="a-z">Title, A to Z</option>
          <option value="z-a">Title, Z to A</option>
        </select>
      )}
      <div className={GRID}>
        {(short ? films.filter((f) => f.trailer).slice(0, 3) : films.slice(0, shown)).map((f) => (
          <Card key={f.wiki} film={f} place={places.get(f)!} day={day} />
        ))}
      </div>
      {!short && films.length > shown && (
        <button type="button" className="key mt-5 min-h-11 max-sm:w-full" onClick={() => setShown((n) => n + 24)}>
          Show more
        </button>
      )}
      {!short && (
        <p className="mt-5 max-w-[62ch] text-sm text-muted">
          In the last seven days people opened the page of {list.films[0].title} on English Wikipedia {formatNumber(list.films[0].reads)} times. The order follows those
          figures, not ticket sales. As of {formatDate(day)}.
        </p>
      )}
    </>
  );
}
