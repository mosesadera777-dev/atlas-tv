"use client";

import { withBase } from "@/config/site";
import { useEffect, useState } from "react";
import type { Channel } from "@/lib/channel-rules";
import { useFavorites } from "@/store/favorites";
import ChannelCard from "./ChannelCard";

/** Favorites, on the front page. Invisible until there are some. */
export default function YourChannels() {
  const { ids, load } = useFavorites();
  const [channels, setChannels] = useState<Channel[]>([]);
  useEffect(() => load(), [load]);
  const wanted = ids.length > 0;
  useEffect(() => {
    if (!wanted) return;
    let gone = false;
    fetch(withBase("/channels.json"))
      .then((r) => (r.ok ? r.json() : []))
      .then((list: Channel[]) => !gone && setChannels(list))
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [wanted]);
  const mine = ids.flatMap((id) => channels.find((c) => c.id === id) ?? []);
  if (mine.length === 0) return null;
  return (
    <section aria-labelledby="yours" className="mt-20">
      <h2 id="yours" className="display mb-6 text-3xl sm:text-4xl">
        Your channels
      </h2>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {mine.map((c) => (
          <ChannelCard key={c.id} channel={c} />
        ))}
      </div>
    </section>
  );
}
