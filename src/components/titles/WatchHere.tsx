"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { runs } from "@/lib/cinema";
import { count } from "@/lib/format";
import type { TitleKind } from "@/lib/titles";
import { useHere } from "@/lib/use-here";
import { play, usePlayer } from "@/store/player";

/** The whole film, or the episodes, where we have them. */
export default function WatchHere({ kind, id }: { kind: TitleKind; id: number }) {
  const here = useHere();
  const refused = usePlayer((s) => s.refused);
  const film = kind === "movie" ? here?.films.find((f) => f.id === id && !refused.includes(f.video)) : undefined;
  if (film)
    return (
      <div className="mt-6">
        <button type="button" onClick={() => play({ kind: "video", id: film.video, name: film.name, league: "", from: film.from })} className="key key-main min-h-12 px-6 text-lg">
          <Play className="size-5" fill="currentColor" aria-hidden="true" /> Watch the whole film
        </button>
        <p className="mt-2 text-sm text-muted">
          Free, {runs(film.seconds)}, from {film.from}
        </p>
      </div>
    );
  const series = kind === "tv" ? (here?.series.filter((s) => s.id === id) ?? []) : [];
  if (series.length === 0) return null;
  return (
    <div className="mt-6">
      <h2 className="font-semibold">Watch it here, free</h2>
      <ul className="mt-2 flex flex-wrap gap-2">
        {series.map((s) => (
          <li key={s.slug}>
            <Link href={`/series/${s.slug}`} prefetch={false} className={`key h-auto min-h-11 gap-1.5 whitespace-normal py-2 ${series.length === 1 ? "key-main" : ""}`}>
              <Play className="size-4 shrink-0" fill="currentColor" aria-hidden="true" />
              {s.season ? `Season ${s.season}` : s.name}
              <span className="font-normal opacity-80">{count(s.episodes, "episode")}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted">Whole episodes from {series[0].from}</p>
    </div>
  );
}
