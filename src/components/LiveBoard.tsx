"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getLeague } from "@/content/leagues";
import type { Video } from "@/lib/feed";
import { keepLoading } from "@/lib/keep-loading";
import { MATCHES, type Answer } from "@/lib/live";
import { MINUTE, useNow } from "@/lib/use-now";
import { usePlayer } from "@/store/player";
import VideoCard from "./VideoCard";

const time = (at: string) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function day(at: string, now: number): string {
  const date = new Date(at).toDateString();
  if (date === new Date(now).toDateString()) return "Today";
  if (date === new Date(now + 24 * 60 * MINUTE).toDateString()) return "Tomorrow";
  return new Date(at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

function Planned({ videos, now }: { videos: Video[]; now: number }) {
  const days = new Map<string, Video[]>();
  for (const v of videos) days.set(day(v.starts!, now), [...(days.get(day(v.starts!, now)) ?? []), v]);
  return (
    <div className="space-y-8">
      {[...days].map(([name, list]) => (
        <section key={name} aria-label={name}>
          <h3 className="border-b border-line-strong pb-2 font-semibold">{name}</h3>
          <ul className="divide-y divide-line">
            {list.map((v) => (
              <li key={v.id} className="flex gap-4 py-3">
                <time dateTime={v.starts} className="w-12 shrink-0 font-mono tabular-nums text-muted">
                  {time(v.starts!)}
                </time>
                <span className="min-w-0">
                  <span className="block break-words font-medium leading-snug"><bdi>{v.title}</bdi></span>
                  <Link href={`/league/${v.league}`} prefetch={false} className="text-sm text-muted hover:text-ink hover:underline">
                    {getLeague(v.by ?? v.league)?.name}
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** What is on now and what comes next, only as YouTube reports it for the visitor's country. */
export default function LiveBoard({ short = false }: { short?: boolean }) {
  const [answer, setAnswer] = useState<Answer | null | undefined>();
  const refused = usePlayer((s) => s.refused);
  const now = useNow(true, MINUTE);
  // A failed refresh keeps what is there.
  useEffect(() => keepLoading(MATCHES, (next) => setAnswer((old) => next ?? old ?? null)), []);

  if (answer === undefined || now === 0) return <p className="panel p-6 text-muted">Looking for live matches…</p>;
  if (!answer?.checked) return <p className="panel p-6 text-muted">We cannot see what is live at the moment. Whole matches are still there to watch.</p>;

  const videos = answer.videos.filter((v) => !refused.includes(v.id));
  const live = videos.filter((v) => v.live && v.match);
  const planned = videos.filter((v) => !v.live && v.starts);
  const next = short ? planned.slice(0, 5) : planned;
  return (
    <div>
      {live.length > 0 ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[30rem]:grid-cols-2 lg:grid-cols-3">
          {live.map((v) => (
            <VideoCard key={v.id} video={v} withLeague />
          ))}
        </div>
      ) : (
        <p className="panel p-6 text-muted">No free match is live in your country this minute. This page looks again by itself.</p>
      )}
      {next.length > 0 && (
        <>
          <h2 className={short ? "display mb-4 mt-10 text-2xl" : "display mb-6 mt-16 text-3xl sm:text-4xl"}>Coming up live</h2>
          <Planned videos={next} now={now} />
          <p className="mt-4 text-sm text-muted">
            Times are yours.{" "}
            {short && planned.length > next.length && (
              <Link href="/live" className="link">
                See all {planned.length} planned matches
              </Link>
            )}
          </p>
        </>
      )}
    </div>
  );
}
