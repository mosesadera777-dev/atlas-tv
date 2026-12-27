"use client";

import { useState } from "react";
import Link from "next/link";
import { getCountry, inSentence } from "@/lib/countries";
import { formatDate, inWords } from "@/lib/format";
import type { FreeList, FreeTitle } from "@/lib/streaming";
import { useFree } from "@/lib/use-free";
import Credit from "./Credit";
import Poster, { POSTER_GRID, POSTER_STRIP, PosterShape } from "./Poster";
import Trouble from "./Trouble";

const placeOf = (list: FreeList) => {
  const country = getCountry(list.country);
  return country ? `in ${inSentence(country)}` : "in your country";
};
const poster = ({ title, on }: FreeTitle) => <Poster key={`${title.kind}${title.id}`} title={title} note={on.length > 0 ? `Free on ${inWords(on.slice(0, 2))}` : undefined} />;

/** One row for other pages. Gone where nothing is known to be free. */
export function FreeStrip() {
  const { list, failed } = useFree();
  if (failed || (list && list.films.length === 0)) return null;
  return (
    <section aria-labelledby="elsewhere" className="mt-20">
      <h2 id="elsewhere" className="display scroll-mt-24 text-3xl sm:text-4xl">
        Free elsewhere
      </h2>
      <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
        Well-known movies that other services show free and legally{list && ` ${placeOf(list)}`}. They play at the service itself.{" "}
        <Link href="/free" className="link">
          See all, with series
        </Link>
      </p>
      <div className={POSTER_STRIP} tabIndex={0} role="group" aria-label="Free elsewhere">
        {list ? list.films.slice(0, 18).map(poster) : Array.from({ length: 8 }, (_, i) => <PosterShape key={i} />)}
      </div>
    </section>
  );
}

function Part({ id, title, list }: { id: string; title: string; list: FreeTitle[] }) {
  const [shown, setShown] = useState(18);
  if (list.length === 0) return null;
  return (
    <section aria-labelledby={id} className="mb-16">
      <h2 id={id} className="display mb-6 text-3xl sm:text-4xl">
        {title}
      </h2>
      <div className={POSTER_GRID}>{list.slice(0, shown).map(poster)}</div>
      {list.length > shown && (
        <button type="button" className="key mt-6 min-h-11 max-sm:w-full" onClick={() => setShown((n) => n + 36)}>
          Show more
        </button>
      )}
    </section>
  );
}

/** The page /free. */
export default function FreeElsewhere() {
  const { list, failed, again } = useFree();
  if (failed) return <Trouble kind="broken" again={again} />;
  if (!list)
    return (
      <div role="status" className={POSTER_GRID}>
        <span className="sr-only">Loading</span>
        {Array.from({ length: 12 }, (_, i) => (
          <PosterShape key={i} />
        ))}
      </div>
    );
  if (list.films.length + list.series.length === 0)
    return (
      <div className="panel p-6">
        <p className="font-semibold">We know of nothing free elsewhere {placeOf(list)}</p>
        <p className="mt-2 text-muted">
          The films on this site play in every country.{" "}
          <Link href="/movies" className="link">
            Go to the free movies
          </Link>
        </p>
      </div>
    );
  return (
    <>
      <Part id="films" title={`Movies, free ${placeOf(list)}`} list={list.films} />
      <Part id="series" title={`Series, free ${placeOf(list)}`} list={list.series} />
      <p className="max-w-[62ch] text-sm text-muted">
        We are not connected with these services. Most show advertisements, and some ask for a free account{list.source === "tmdb" && " or a library card"}. What is free changes, so the service has the last word.
        {list.at && ` As of ${formatDate(list.at)}.`}
      </p>
      <Credit streaming={list.source === "streaming"} where={list.source === "tmdb"} />
    </>
  );
}
