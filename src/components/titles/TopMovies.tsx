"use client";

import type { BoxOffice } from "@/lib/box-office";
import { formatMillions } from "@/lib/format";
import type { Rows } from "@/lib/titles";
import { useTitles } from "@/lib/use-titles";
import Tickets from "../Tickets";
import Poster, { POSTER_STRIP, PosterShape } from "./Poster";

/**
 * The biggest films of the moment: the box office of last weekend, or else what is in cinemas now. Without a source that
 * knows films, those that most people look up. `strict` shows only the real box office, or nothing.
 */
export default function TopMovies({ initial, strict = false }: { initial: BoxOffice; strict?: boolean }) {
  const { data, waiting } = useTitles<Rows>("rows");
  const row = (["boxoffice", ...(strict ? [] : (["theaters"] as const))] as const).map((id) => data?.rows.find((r) => r.id === id)).find(Boolean);
  if (!row) {
    if (strict) return null;
    if (!waiting) return <Tickets initial={initial} short />;
    return (
      <div role="status" className={POSTER_STRIP}>
        <span className="sr-only">Loading</span>
        {Array.from({ length: 8 }, (_, i) => (
          <PosterShape key={i} />
        ))}
      </div>
    );
  }
  const earned = row.id === "boxoffice";
  const strip = (
    <div className={POSTER_STRIP} tabIndex={0} role="group" aria-label={earned ? "Box office" : "In cinemas"}>
      {row.list.map((t, i) => (
        <Poster key={t.id} title={t} rank={earned ? i + 1 : undefined} note={t.earned ? formatMillions(t.earned) : undefined} />
      ))}
    </div>
  );
  if (!strict)
    return (
      <>
        {strip}
        {earned && <p className="mt-2 text-sm text-muted">What the films earned in the cinemas of the United States last weekend. Figures from Trakt.</p>}
      </>
    );
  return (
    <section aria-labelledby="weekend" className="mb-6">
      <h2 id="weekend" className="display text-3xl sm:text-4xl">
        Last weekend
      </h2>
      <p className="mb-5 mt-2 text-muted">The ten films that earned most in the cinemas of the United States. Figures from Trakt.</p>
      {strip}
      <h2 className="display mt-14 text-3xl sm:text-4xl">Most looked up</h2>
    </section>
  );
}
