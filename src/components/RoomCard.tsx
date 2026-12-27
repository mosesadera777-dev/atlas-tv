"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import type { Room } from "@/content/film-makers";
import { pictureOf } from "@/lib/dailymotion";
import { shortTitle } from "@/lib/cinema";
import { MINUTE, useNow } from "@/lib/use-now";
import { play, usePlayer } from "@/store/player";
import { hour, useShowing } from "./CinemaRoom";

export const enter = (room: Pick<Room, "slug" | "name">) => play({ kind: "room", id: room.slug, name: room.name });

/** A cinema room with the film that runs in it now. */
export default function RoomCard({ room, href }: { room: Room; href?: string }) {
  const [now, next] = useShowing(room.slug);
  const time = useNow(true, MINUTE);
  const active = usePlayer((s) => s.current?.kind === "room" && s.current.id === room.slug);
  const done = now && time ? Math.min(100, Math.max(0, ((time - now.from) / (now.to - now.from)) * 100)) : 0;
  return (
    <article className={`panel flex min-w-0 flex-col overflow-hidden ${active ? "border-needle" : "hover:border-line-strong"}`}>
      <button type="button" onClick={() => enter(room)} className="group relative block aspect-video w-full overflow-hidden bg-sunken text-left" aria-label={`Enter: ${room.name}`}>
        {now && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pictureOf(now.film.id)} alt="" width={320} height={180} loading="lazy" className="size-full object-cover" />
        )}
        <span className="absolute bottom-3 left-2 flex size-10 items-center justify-center rounded-full bg-needle text-on-needle transition-transform group-hover:scale-110">
          <Play className="size-4 translate-x-px" fill="currentColor" aria-hidden="true" />
        </span>
        <span className="absolute right-2 top-2 flex items-center gap-1.5 rounded-sm bg-[#0d1014] px-2 py-1 text-xs font-semibold text-[#6fe0a4]">
          <span className="lamp lamp-on" aria-hidden="true" />
          Running now
        </span>
        <span className="absolute inset-x-0 bottom-0 h-1 bg-black/50" aria-hidden="true">
          <span className="block h-full bg-needle" style={{ width: `${done}%` }} />
        </span>
      </button>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="font-semibold leading-snug">
          {href ? (
            <Link href={href} className="hover:underline">
              {room.name}
            </Link>
          ) : (
            room.name
          )}
        </h3>
        <p className="line-clamp-2 min-h-[2.6em] text-sm leading-snug">{now ? <bdi>{shortTitle(now.film.title)}</bdi> : "Looking at the clock…"}</p>
        <p className="mt-auto line-clamp-1 text-sm text-muted">
          {next && (
            <>
              {hour(next.from)} <bdi>{shortTitle(next.film.title)}</bdi>
            </>
          )}
        </p>
      </div>
    </article>
  );
}
