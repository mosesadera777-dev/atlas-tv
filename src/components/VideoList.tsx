"use client";

import { useEffect, useState } from "react";
import { GROUPS, getLeague, type Group } from "@/content/leagues";
import type { Video } from "@/lib/feed";
import { usePlayer } from "@/store/player";
import VideoCard from "./VideoCard";

type Filter = "all" | "matches" | Group;
const STEP = 12;

/**
 * Starts with the snapshot that the page was built with, then asks the Worker
 * for what is new. If that fails, the snapshot simply stays.
 */
export default function VideoList({ initial, source, by }: { initial: Video[]; source: string; by: "region" | "kind" }) {
  const [found, setVideos] = useState(initial);
  const refused = usePlayer((s) => s.refused);
  const videos = found.filter((v) => !refused.includes(v.id));
  const [checked, setChecked] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(STEP);

  useEffect(() => {
    const control = new AbortController();
    const load = async () => {
      try {
        const res = await fetch(source, { signal: control.signal });
        if (!res.ok) return;
        const data = (await res.json()) as { checked: boolean; videos: Video[] };
        if (!Array.isArray(data.videos) || (data.videos.length === 0 && !data.checked)) return;
        setVideos(data.videos);
        setChecked(data.checked);
      } catch {
        /* offline, or the page runs without the Worker */
      }
    };
    void load();
    const timer = setInterval(() => document.visibilityState === "visible" && void load(), 180_000);
    return () => {
      control.abort();
      clearInterval(timer);
    };
  }, [source]);

  // Our broadcasters that do not name a competition show European football.
  const groupOf = (v: Video) => {
    const group = getLeague(v.league)?.group;
    return group === "Broadcasters" ? "Europe" : group;
  };
  const passes = (v: Video, f: Filter) => f === "all" || (f === "matches" ? v.match : groupOf(v) === f);
  const options: { value: Filter; label: string }[] =
    by === "kind"
      ? [{ value: "all", label: "Everything" }, { value: "matches", label: "Whole matches" }]
      : [{ value: "all", label: "Everywhere" }, ...GROUPS.map((g) => ({ value: g as Filter, label: g }))];
  const useful = options.filter((o) => o.value === "all" || videos.some((v) => passes(v, o.value)));
  const list = videos.filter((v) => passes(v, filter));

  return (
    <div>
      {useful.length > 1 && (
        <div role="group" aria-label="Filter" className="mb-5 flex flex-wrap gap-2">
          {useful.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={filter === o.value}
              onClick={() => {
                setFilter(o.value);
                setShown(STEP);
              }}
              className={`key ${filter === o.value ? "key-on" : ""}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
      {list.length === 0 ? (
        <p className="panel p-6 text-muted">Nothing here can be played in your country at the moment.</p>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[30rem]:grid-cols-2 lg:grid-cols-3">
          {list.slice(0, shown).map((v) => (
            <VideoCard key={v.id} video={v} withLeague={by === "region"} />
          ))}
        </div>
      )}
      {list.length > shown && (
        <button type="button" className="key mt-5 min-h-11 max-sm:w-full" onClick={() => setShown((n) => n + STEP)}>
          Show more
        </button>
      )}
      <p className="mt-4 text-sm text-muted">
        {checked
          ? "Only videos that YouTube shows in your country are listed."
          : "Some matches are blocked in some countries, because the league has sold the rights there. The player tells you when that is the case."}
      </p>
    </div>
  );
}
