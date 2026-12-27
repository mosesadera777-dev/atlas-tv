"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { getMaker } from "@/content/film-makers";
import { ownerName } from "@/content/owners";
import { onArchive } from "@/lib/archive";
import { pictureOf } from "@/lib/dailymotion";
import { filmYear } from "@/lib/film-year";
import { runs, shortTitle, type Film } from "@/lib/cinema";
import { formatDate } from "@/lib/format";
import { useHere } from "@/lib/use-here";
import { play, usePlayer } from "@/store/player";

export default function FilmCard({ film }: { film: Film }) {
  const active = usePlayer((s) => s.current?.id === film.id);
  const maker = getMaker(film.by);
  const from = ownerName(film.by);
  const name = shortTitle(film.title);
  const trailer = maker?.shows === "trailers";
  const page = useHere()?.films.find((f) => f.video === film.id)?.id;
  const made = maker && !trailer ? filmYear(film) : undefined;
  const year = made && !name.includes(String(made)) && !film.at.startsWith(String(made)) ? made : undefined;
  return (
    <article className={`panel flex min-w-0 flex-col overflow-hidden ${active ? "border-needle" : "hover:border-line-strong"}`}>
      <button
        type="button"
        onClick={() => play({ kind: "video", id: film.id, name, league: "", from })}
        className="group relative block aspect-video w-full overflow-hidden bg-sunken text-left"
        aria-label={`Play: ${name}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pictureOf(film.id)} alt="" width={320} height={180} loading="lazy" className="size-full object-cover" />
        <span className="absolute bottom-2 left-2 flex size-10 items-center justify-center rounded-full bg-needle text-on-needle transition-transform group-hover:scale-110">
          <Play className="size-4 translate-x-px" fill="currentColor" aria-hidden="true" />
        </span>
        {!trailer && <span className="absolute bottom-2 right-2 rounded-sm bg-[#0d1014] px-2 py-1 text-xs font-semibold text-white">{runs(film.seconds)}</span>}
      </button>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 font-semibold leading-snug" title={film.title}>
          <bdi>{name}</bdi>
        </h3>
        <p className="mt-auto text-sm text-muted">
          {from}
          {year && `, film of ${year}`}
          {!onArchive(film.id) && (
            <>
              , <time dateTime={film.at}>{formatDate(film.at)}</time>
            </>
          )}
          {page && (
            <>
              ,{" "}
              <Link href={`/title?movie=${page}`} prefetch={false} className="link whitespace-nowrap" aria-label={`Story and cast of ${name}`}>
                story and cast
              </Link>
            </>
          )}
        </p>
      </div>
    </article>
  );
}
