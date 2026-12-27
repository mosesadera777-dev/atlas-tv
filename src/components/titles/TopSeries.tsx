"use client";

import type { Rows } from "@/lib/titles";
import { useTitles } from "@/lib/use-titles";
import Poster, { POSTER_STRIP, PosterShape } from "./Poster";
import Trouble from "./Trouble";

/** The series that most people follow at the moment, with their episodes and where they are shown. */
export default function TopSeries() {
  const { data, trouble, again } = useTitles<Rows>("rows");
  if (trouble) return <Trouble kind={trouble} again={again} />;
  // Without a source of its own list, TVmaze's best known series with new episodes this week.
  const list = (data?.rows.find((r) => r.id === "series") ?? (data?.source === "tvmaze" ? data.rows.find((r) => r.id === "trending") : undefined))?.list;
  if (data && !list) return <Trouble kind="broken" again={again} />;
  return (
    <div className={POSTER_STRIP} tabIndex={0} role="group" aria-label="Series showing now">
      {list ? list.map((t) => <Poster key={`${t.kind}${t.id}`} title={t} />) : Array.from({ length: 8 }, (_, i) => <PosterShape key={i} />)}
    </div>
  );
}
