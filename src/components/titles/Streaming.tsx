"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BOX_OFFICE } from "@/lib/shows";
import { nowInCinemas } from "@/lib/room-films";
import { withBase } from "@/config/site";
import { getCountry } from "@/lib/countries";
import { formatDate } from "@/lib/format";
import { SERVICES, serviceName, type Arrival, type Edition, type ServiceId } from "@/lib/streaming";
import type { TitleCard } from "@/lib/titles";
import { Card, GRID } from "../Tickets";
import Credit from "./Credit";
import Poster, { POSTER_STRIP, PosterShape } from "./Poster";
import Trouble from "./Trouble";

function Strip({ id, title, lead, children }: { id: string; title: string; lead?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="display text-3xl sm:text-4xl">
        {title}
      </h2>
      {lead && <p className="mt-2 text-muted">{lead}</p>}
      <div className={`mt-5 ${POSTER_STRIP}`} tabIndex={0} role="group" aria-label={title}>
        {children}
      </div>
    </section>
  );
}
const ranked = (list: TitleCard[], top: boolean) => list.map((t, i) => <Poster key={t.id} title={t} rank={top ? i + 1 : undefined} />);
const dated = (list: Arrival[]) => list.map((a) => <Poster key={a.service + a.title.id + a.date} title={a.title} note={formatDate(a.date)} />);

/** What the big services show: their own top lists, what came and what comes. */
export default function Streaming() {
  const params = useSearchParams();
  const [edition, setEdition] = useState<Edition | null>(null);
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);
  const [known, setKnown] = useState(BOX_OFFICE);
  const [shown, setShown] = useState(6);
  useEffect(() => {
    let here = true;
    void nowInCinemas().then((l) => here && l.streams && setKnown(l));
    return () => {
      here = false;
    };
  }, []);
  useEffect(() => {
    const control = new AbortController();
    fetch(withBase("/api/streaming"), { signal: control.signal })
      .then((res) => (res.ok ? (res.json() as Promise<Edition>) : Promise.reject(new Error(String(res.status)))))
      .then(setEdition)
      .catch(() => control.signal.aborted || setFailed(true));
    return () => control.abort();
  }, [turn]);

  if (failed)
    return (
      <Trouble
        kind="broken"
        again={() => {
          setFailed(false);
          setTurn((n) => n + 1);
        }}
      />
    );
  if (!edition)
    return (
      <div role="status">
        <span className="sr-only">Loading</span>
        <div aria-hidden="true" className="mb-10 flex animate-pulse gap-2 motion-reduce:animate-none">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-11 w-28 rounded-md bg-sunken" />
          ))}
        </div>
        <div className={POSTER_STRIP}>
          {Array.from({ length: 7 }, (_, i) => (
            <PosterShape key={i} />
          ))}
        </div>
      </div>
    );

  const top = edition.source === "streaming";
  // The services' own lists are better. Without them we show what Wikidata knows.
  const streams = top ? [] : (known.streams ?? []);
  const has = SERVICES.filter((s) => edition.services.some((x) => x.id === s.id) || streams.some((t) => t.on?.includes(s.id)));
  const on = has.find((s) => s.id === params.get("on"))?.id ?? has[0]?.id;
  const tickets = streams.filter((t) => t.on?.includes(on!));
  const pick = (id: ServiceId) => {
    setShown(6);
    window.history.replaceState(null, "", `${window.location.pathname}?on=${id}`);
  };
  const list = edition.services.find((s) => s.id === on) ?? { films: [], series: [] };
  const day = known.syncedAt.slice(0, 10);
  const country = getCountry(edition.country)?.name;
  const of = (arrivals: Arrival[]) => arrivals.filter((a) => a.service === on).slice(0, 30);
  if (!on) return <p className="panel p-6 text-muted">There is nothing to list today.</p>;
  const name = serviceName(on);
  return (
    <>
      <div role="group" aria-label="Service" className="mb-10 flex flex-wrap gap-2">
        {has.map((s) => (
          <button key={s.id} type="button" aria-pressed={s.id === on} onClick={() => pick(s.id)} className={`key min-h-11 ${s.id === on ? "key-on" : ""}`}>
            {s.name}
          </button>
        ))}
      </div>
      <div className="space-y-14">
        {[tickets.filter((t) => !t.series), tickets.filter((t) => t.series)].map((part, i) => part.length > 0 && (
          <section key={i} aria-labelledby={`known-${i}`}>
            <h2 id={`known-${i}`} className="display text-3xl sm:text-4xl">
              {i === 0 ? "Movies" : "Series"} on {name}
            </h2>
            <p className="mt-2 text-muted">From the last twelve months and the next weeks. What most people look up comes first, then the newest.</p>
            <div className={`mt-5 ${GRID}`}>
              {part.slice(0, shown).map((t) => (
                <Card key={t.wiki} film={t} day={day} />
              ))}
            </div>
            {part.length > shown && (
              <button type="button" className="key mt-5 min-h-11 max-sm:w-full" onClick={() => setShown((n) => n + 24)}>
                Show more
              </button>
            )}
          </section>
        ))}
        {list.films.length > 0 && (
          <Strip id="films" title={`Top movies on ${name}`} lead={country && `The service’s own list (${country}).`}>
            {ranked(list.films, top)}
          </Strip>
        )}
        {list.series.length > 0 && (
          <Strip id="series" title={top ? `Top series on ${name}` : `New episodes on ${name}`} lead={top ? (country && `The service’s own list (${country}).`) : "Series with episodes this week, the best-known first."}>
            {ranked(list.series, top)}
          </Strip>
        )}
        {of(edition.fresh).length > 0 && (
          <Strip id="fresh" title={`New on ${name}`} lead="The latest titles that came to the service.">
            {dated(of(edition.fresh))}
          </Strip>
        )}
        {of(edition.soon).length > 0 && (
          <Strip id="soon" title={`Coming to ${name}`}>
            {dated(of(edition.soon))}
          </Strip>
        )}
      </div>
      <p className="mt-12 max-w-[62ch] text-sm text-muted">
        These services are paid, and we are not connected with them. For whole films without paying, go to{" "}
        <Link href="/movies" className="link">
          Free movies
        </Link>
        , or see what is{" "}
        <Link href="/free" className="link">
          free on other services
        </Link>
        . {country && `Lists for: ${country}${edition.country === "US" ? ", shown everywhere that has no lists of its own" : ""}.`} As of {formatDate(edition.at.slice(0, 10))}.
      </p>
      {!top && (
        <p className="mt-3 max-w-[62ch] text-sm text-muted">
          Movies and series from{" "}
          <a href="https://www.wikidata.org" target="_blank" rel="noopener" className="link">
            Wikidata
          </a>
          , free for everyone to use.
        </p>
      )}
      <Credit streaming={top} titles={!top} />
    </>
  );
}
