"use client";

import { useState } from "react";
import { ROOMS } from "@/content/film-makers";
import { runs } from "@/lib/cinema";
import { useHere } from "@/lib/use-here";
import { filmCard, type FilmHere } from "@/lib/watch";
import Poster, { POSTER_GRID } from "./Poster";

const PAGE = 18;

/** Posters of whole films on this site, by kind. `initial` is rendered on the server, without the short ones. */
export default function WholeFilms({ initial, total }: { initial: FilmHere[]; total: number }) {
  const [room, setRoom] = useState("");
  const [shown, setShown] = useState(PAGE);
  const all = useHere()?.films;
  const found = all?.filter((f) => (room ? f.room === room : f.room !== "shorts")) ?? initial;
  const rooms = all ? ROOMS.filter((r) => !r.trial && all.some((f) => f.room === r.slug)) : [];
  return (
    <div>
      <div role="group" aria-label="Kind of film" className="mb-6 flex min-h-11 flex-wrap gap-2">
        {rooms.length > 0 &&
          [{ slug: "", name: "All films" }, ...rooms].map((r) => (
            <button
              key={r.slug}
              type="button"
              aria-pressed={room === r.slug}
              onClick={() => {
                setRoom(r.slug);
                setShown(PAGE);
              }}
              className={`key min-h-11 ${room === r.slug ? "key-on" : ""}`}
            >
              {r.name}
            </button>
          ))}
      </div>
      <div className={POSTER_GRID}>
        {found.slice(0, shown).map((f) => (
          <Poster key={f.id} title={filmCard(f)} note={runs(f.seconds)} />
        ))}
      </div>
      {shown < (all ? found.length : total) && (
        <button type="button" className="key mt-6 min-h-11 max-sm:w-full" onClick={() => setShown((n) => n + PAGE * 2)}>
          Show more films
        </button>
      )}
    </div>
  );
}
