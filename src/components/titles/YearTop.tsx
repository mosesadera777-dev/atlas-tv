"use client";

import { useEffect, useState } from "react";
import { wikiUrl, type BoxOffice } from "@/lib/box-office";
import { formatMillions } from "@/lib/format";
import { nowInCinemas } from "@/lib/room-films";
import Poster, { POSTER_STRIP } from "./Poster";

/** The ten films that earned most in the whole world this year. Collected ahead of time. */
export default function YearTop({ initial }: { initial?: BoxOffice["year"] }) {
  const [top, setTop] = useState(initial);
  useEffect(() => {
    let here = true;
    void nowInCinemas().then((l) => here && l.year && setTop(l.year));
    return () => {
      here = false;
    };
  }, []);
  if (!top) return null;
  return (
    <section aria-labelledby="year" className="mb-14">
      <h2 id="year" className="display text-3xl sm:text-4xl">
        Top 10 of {top.year}
      </h2>
      <p className="mb-5 mt-2 text-muted">
        The films that earned most in cinemas around the world. Figures from{" "}
        <a href={wikiUrl({ wiki: `${top.year} in film` })} target="_blank" rel="noopener" className="link">
          Wikipedia
        </a>
        .
      </p>
      <div className={POSTER_STRIP} tabIndex={0} role="group" aria-label={`Top 10 of ${top.year}`}>
        {top.films.flatMap((f, i) =>
          f.tmdb ? [<Poster key={f.wiki} title={{ kind: "movie", id: f.tmdb, title: f.title, poster: `/api/titles/picture/of/movie/${f.tmdb}`, genres: [] }} rank={i + 1} note={formatMillions(f.gross)} />] : [],
        )}
      </div>
    </section>
  );
}
