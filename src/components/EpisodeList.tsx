"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { runs, shortTitle } from "@/lib/cinema";
import { onDailymotion, pictureOf } from "@/lib/dailymotion";
import { getCountry, inSentence } from "@/lib/countries";
import { isClosed, type Series } from "@/lib/series";
import { useStations } from "@/lib/use-stations";
import { playEpisode, usePlayer } from "@/store/player";

const STEP = 40;

/** The episodes in order. On YouTube the next one starts by itself. */
export default function EpisodeList({ series, maker }: { series: Series; maker: string }) {
  const [shown, setShown] = useState(STEP);
  const current = usePlayer((s) => s.current?.id);
  const refused = usePlayer((s) => s.refused);
  const code = useStations()?.country ?? "";
  const country = getCountry(code);
  const list = series.episodes.filter((e) => !refused.includes(e.id));
  const label = (e: Series["episodes"][number]) => (e.n ? `Episode ${e.n}` : shortTitle(e.title));
  const start = (at: number) => playEpisode(list.map((e) => ({ kind: "video", id: e.id, name: e.n ? `${series.name}, episode ${e.n}` : shortTitle(e.title), league: "", from: maker })), at);
  if (list.length === 0) return <p className="panel p-6 text-muted">These episodes were taken down by their owner.</p>;
  return (
    <div>
      {isClosed(series, code) && (
        <p role="status" className="panel mb-5 p-4">
          {onDailymotion(list[0].id) ? "Dailymotion" : "YouTube"} does not show this series{country ? ` in ${inSentence(country)}` : " in your country"}, because its owner sold it to somebody else there.
        </p>
      )}
      <button type="button" className="key key-main min-h-11" onClick={() => start(0)}>
        <Play className="size-4" fill="currentColor" aria-hidden="true" /> Play from the start
      </button>
      {onDailymotion(list[0].id) && <p className="mt-3 text-sm text-muted">This series plays from Dailymotion, which may show advertisements of its own.</p>}
      <ol className="mt-6 grid gap-x-8 border-t border-line-strong md:grid-cols-2">
        {list.slice(0, shown).map((e, i) => (
          <li key={e.id} className="border-b border-line">
            <button type="button" onClick={() => start(i)} aria-current={current === e.id || undefined} className="group flex w-full items-center gap-3 py-2.5 text-left" title={e.title}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pictureOf(e.id, true)} alt="" width={80} height={60} loading="lazy" className="aspect-video w-20 shrink-0 rounded-sm bg-sunken object-cover" />
              <span className="min-w-0 flex-1">
                <span className={`line-clamp-2 font-medium leading-snug group-hover:underline ${current === e.id ? "text-needle" : ""}`}>
                  <bdi>{label(e)}</bdi>
                </span>
                <span className="text-sm text-muted">{current === e.id ? "Playing now" : runs(e.seconds)}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      {list.length > shown && (
        <button type="button" className="key mt-5 min-h-11 max-sm:w-full" onClick={() => setShown((n) => n + STEP * 2)}>
          Show more episodes
        </button>
      )}
    </div>
  );
}
