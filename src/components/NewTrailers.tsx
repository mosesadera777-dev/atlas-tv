"use client";

import { useEffect, useState } from "react";
import type { Film } from "@/lib/cinema";
import { roomFilms } from "@/lib/room-films";
import FilmCard from "./FilmCard";

/** Starts with what the page was built with, then shows what is new since. */
export default function NewTrailers({ initial }: { initial: Film[] }) {
  const [list, setList] = useState(initial);
  useEffect(() => {
    let here = true;
    void roomFilms("trailers").then(({ films }) => here && films.length > 0 && setList(films.slice(0, initial.length)));
    return () => {
      here = false;
    };
  }, [initial.length]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[30rem]:grid-cols-2 lg:grid-cols-3">
      {list.map((f) => (
        <FilmCard key={f.id} film={f} />
      ))}
    </div>
  );
}
