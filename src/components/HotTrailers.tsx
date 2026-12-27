"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { HotTrailer } from "@/lib/box-office";
import { formatDate } from "@/lib/format";
import { nowInCinemas } from "@/lib/room-films";
import { titleHref } from "@/lib/titles";
import { usePlayer } from "@/store/player";
import { GRID, TrailerButton } from "./Tickets";

function HotCard({ trailer: t }: { trailer: HotTrailer }) {
  const active = usePlayer((s) => s.current?.id === t.id);
  return (
    <article className={`panel flex min-w-0 flex-col overflow-hidden ${active ? "border-needle" : ""}`}>
      <TrailerButton id={t.id} title={t.title} kind="Trailer" from="KinoCheck" />
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="font-semibold leading-snug">{t.title}</h3>
        <p className="text-sm text-muted">
          {t.kind === "tv" ? "Series" : "Movie"}, posted <time dateTime={t.at}>{formatDate(t.at)}</time>
        </p>
        <p className="mt-auto text-sm">
          <Link href={titleHref({ kind: t.kind, id: t.tmdb })} prefetch={false} className="link">
            About the {t.kind === "tv" ? "series" : "film"}
          </Link>
        </p>
      </div>
    </article>
  );
}

/** The trailers that most people watch now. Collected ahead of time, so nobody waits for KinoCheck. */
export default function HotTrailers({ initial }: { initial: HotTrailer[] }) {
  const [list, setList] = useState(initial);
  const [all, setAll] = useState(false);
  useEffect(() => {
    let here = true;
    void nowInCinemas().then((l) => here && l.hot && setList(l.hot));
    return () => {
      here = false;
    };
  }, []);
  if (!list.length) return null;
  return (
    <section aria-labelledby="hot" className="mb-14">
      <h2 id="hot" className="display text-3xl sm:text-4xl">
        Most watched now
      </h2>
      <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
        Films and series that people are waiting for. Trailers from{" "}
        <a href="https://kinocheck.com" target="_blank" rel="noopener" className="link">
          KinoCheck
        </a>
        .
      </p>
      <div className={GRID}>
        {list.slice(0, all ? undefined : 6).map((t) => (
          <HotCard key={t.id} trailer={t} />
        ))}
      </div>
      {!all && list.length > 6 && (
        <button type="button" className="key mt-5 min-h-11 max-sm:w-full" onClick={() => setAll(true)}>
          Show more
        </button>
      )}
    </section>
  );
}
