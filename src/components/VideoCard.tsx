"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { getLeague } from "@/content/leagues";
import type { Video } from "@/lib/feed";
import { formatDate } from "@/lib/format";
import { MINUTE, useNow } from "@/lib/use-now";
import { play, usePlayer } from "@/store/player";

/** "3 hours ago" for the last day, a date for everything older. */
export function ago(at: string, now: number): string | null {
  const minutes = Math.round((now - Date.parse(at)) / 60_000);
  if (minutes < 0 || minutes >= 24 * 60) return null;
  if (minutes < 60) return minutes <= 1 ? "just now" : `${minutes} minutes ago`;
  const hours = Math.floor(minutes / 60);
  return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
}

/** "20:45", or "Sun 20:45" on another day, in the visitor's own time. */
export function startsAt(starts: string, now: number): string {
  const at = new Date(starts);
  const time = at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return at.toDateString() === new Date(now).toDateString() ? time : `${at.toLocaleDateString("en-GB", { weekday: "short" })} ${time}`;
}

export default function VideoCard({ video, withLeague }: { video: Video; withLeague: boolean }) {
  const now = useNow(true, MINUTE);
  const active = usePlayer((s) => s.current?.id === video.id);
  const league = getLeague(video.league);
  const by = video.by ? getLeague(video.by) : undefined;
  const recent = now ? ago(video.at, now) : null;
  return (
    <article className={`panel flex min-w-0 flex-col overflow-hidden ${active ? "border-needle" : "hover:border-line-strong"}`}>
      <button
        type="button"
        onClick={() => play({ kind: "video", id: video.id, name: video.title, league: video.league })}
        className="group relative block aspect-video w-full overflow-hidden bg-sunken text-left"
        aria-label={`Play: ${video.title}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`} alt="" width={320} height={180} loading="lazy" className="size-full object-cover" />
        <span className="absolute bottom-2 left-2 flex size-10 items-center justify-center rounded-full bg-needle text-on-needle transition-transform group-hover:scale-110">
          <Play className="size-4 translate-x-px" fill="currentColor" aria-hidden="true" />
        </span>
        {video.live ? (
          <span className="absolute right-2 top-2 flex items-center gap-1.5 rounded-sm bg-[#0d1014] px-2 py-1 text-xs font-semibold text-[#6fe0a4]">
            <span className="lamp lamp-on" aria-hidden="true" />
            Live
          </span>
        ) : video.starts ? (
          <span className="absolute right-2 top-2 rounded-sm bg-[#0d1014] px-2 py-1 text-xs font-semibold text-[#9cc2ff]">Starts {now ? startsAt(video.starts, now) : "soon"}</span>
        ) : video.match ? (
          <span className="absolute right-2 top-2 rounded-sm bg-[#0d1014] px-2 py-1 text-xs font-semibold text-white">Whole match</span>
        ) : null}
      </button>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 font-semibold leading-snug" title={video.title}>
          <bdi>{video.title}</bdi>
        </h3>
        <p className="mt-auto text-sm text-muted">
          {withLeague && league && league !== by && (
            <>
              <Link href={`/league/${league.slug}`} prefetch={false} className="hover:text-ink hover:underline">
                {league.name}
              </Link>
              {", "}
            </>
          )}
          {by && (
            <>
              <Link href={`/league/${by.slug}`} prefetch={false} className="hover:text-ink hover:underline">
                {by.name}
              </Link>
              {", "}
            </>
          )}
          <time dateTime={video.starts ?? video.at}>{video.starts ? "not started yet" : (recent ?? formatDate(video.at.slice(0, 10)))}</time>
        </p>
      </div>
    </article>
  );
}
