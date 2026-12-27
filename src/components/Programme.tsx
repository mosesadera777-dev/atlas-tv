"use client";

import { Play } from "lucide-react";
import type { Room } from "@/content/film-makers";
import { ownerName } from "@/content/owners";
import { runs, shortTitle } from "@/lib/cinema";
import { hour, useShowing } from "./CinemaRoom";
import { enter } from "./RoomCard";

/** What a room shows now and next, in the visitor's own time. */
export default function Programme({ room }: { room: Room }) {
  const list = useShowing(room.slug, 7);
  return (
    <div className="panel p-5 sm:p-6">
      <button type="button" className="key key-main min-h-11" onClick={() => enter(room)}>
        <Play className="size-4" fill="currentColor" aria-hidden="true" /> Enter the room
      </button>
      {list.length === 0 ? (
        <p className="mt-5 text-muted">Looking at the clock…</p>
      ) : (
        <ol className="mt-5 divide-y divide-line border-t border-line-strong">
          {list.map((s, i) => (
            <li key={s.from} className="flex gap-4 py-3">
              <time dateTime={new Date(s.from).toISOString()} className="w-12 shrink-0 font-mono tabular-nums text-muted">
                {hour(s.from)}
              </time>
              <span className="min-w-0">
                <span className="block break-words font-medium leading-snug">
                  <bdi>{shortTitle(s.film.title)}</bdi>
                </span>
                <span className="text-sm text-muted">
                  {i === 0 && <strong className="font-semibold text-ink">Running now, </strong>}
                  {ownerName(s.film.by)}, {runs(s.film.seconds)}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
