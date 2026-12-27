"use client";

import { useState } from "react";
import { formatDate } from "@/lib/format";
import type { Episode, Season, TitleCard } from "@/lib/titles";
import { useTitles } from "@/lib/use-titles";
import Picture from "./Picture";
import { Rating } from "./Poster";
import Trouble from "./Trouble";

/** The season that is on now: the last one that has begun. */
const newest = (seasons: Season[], day: string) => seasons.findLast((s) => s.number > 0 && s.date && s.date <= day) ?? seasons[0];

export default function Episodes({ title, seasons }: { title: Pick<TitleCard, "kind" | "id">; seasons: Season[] }) {
  const [day] = useState(() => new Date().toISOString().slice(0, 10));
  const [picked, setPicked] = useState(() => newest(seasons, day).id);
  const { data, trouble, again } = useTitles<{ episodes: Episode[] }>(`${title.kind}/${title.id}/season/${picked}`);
  return (
    <section aria-labelledby="episodes" className="mt-14">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="episodes" className="display text-3xl sm:text-4xl">
          Episodes
        </h2>
        <select value={picked} onChange={(e) => setPicked(Number(e.target.value))} aria-label="Season" className="field sm:w-auto">
          {seasons.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.episodes ? ` (${s.episodes} episodes)` : ""}
            </option>
          ))}
        </select>
      </div>
      {trouble ? (
        <Trouble kind={trouble} again={again} />
      ) : !data ? (
        <div role="status" className="space-y-4">
          <span className="sr-only">Loading</span>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} aria-hidden="true" className="flex animate-pulse gap-4 motion-reduce:animate-none">
              <div className="aspect-video w-32 shrink-0 rounded-md bg-sunken sm:w-52" />
              <div className="flex-1 space-y-2 pt-1">
                <div className="h-4 w-1/2 rounded-sm bg-sunken" />
                <div className="h-3.5 w-1/3 rounded-sm bg-sunken" />
                <div className="h-3.5 w-full rounded-sm bg-sunken max-sm:hidden" />
              </div>
            </div>
          ))}
        </div>
      ) : data.episodes.length === 0 ? (
        <p className="panel p-6 text-muted">The episodes of this season are not known yet.</p>
      ) : (
        <ol className="border-t border-line">
          {data.episodes.map((e, i) => (
            <li key={i} className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-4 gap-y-2 border-b border-line py-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
              <Picture name={e.still} size="still" className="aspect-video w-full self-start rounded-md sm:row-span-2" />
              <div className="min-w-0 self-center sm:self-start">
                <h3 className="font-semibold leading-snug">
                  {e.number !== undefined && `${e.number}. `}
                  <bdi>{e.name}</bdi>
                </h3>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted">
                  {e.date && (
                    <span>
                      {e.date > day && "Comes "}
                      <time dateTime={e.date}>{formatDate(e.date)}</time>
                    </span>
                  )}
                  {e.minutes && <span>{e.minutes} min</span>}
                  <Rating value={e.rating} />
                </p>
              </div>
              {e.about && <p className="max-w-[68ch] text-sm leading-relaxed text-muted max-sm:col-span-2 max-sm:line-clamp-4">{e.about}</p>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
