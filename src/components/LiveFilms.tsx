"use client";

import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { getMaker } from "@/content/film-makers";
import type { LiveFilm } from "@/lib/cinema";
import { newestTrailers } from "@/lib/room-films";
import { play } from "@/store/player";

/** Studios that broadcast around the clock on their own channel. */
export default function LiveFilms({ initial }: { initial: LiveFilm[] }) {
  const [list, setList] = useState(initial);
  useEffect(() => {
    let here = true;
    void newestTrailers().then((t) => here && setList(t.live));
    return () => {
      here = false;
    };
  }, []);
  if (list.length === 0) return null;
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
      {list.map((l) => {
        const name = l.title.replace(/[🔴🚀]|\bLIVE:?\s*/gu, "").split("|")[0].trim();
        return (
          <li key={l.id}>
            <button type="button" onClick={() => play({ kind: "video", id: l.id, name, league: "", from: getMaker(l.by)?.name })} className="panel flex w-full items-center gap-3 p-3 text-left hover:border-line-strong">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-needle text-on-needle">
                <Play className="size-4 translate-x-px" fill="currentColor" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold"><bdi>{name}</bdi></span>
                <span className="block text-sm text-muted">{getMaker(l.by)?.name}, live</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
