"use client";

import { useEffect } from "react";
import { Heart, Play, Tv } from "lucide-react";
import type { Channel } from "@/lib/channel-rules";
import { useFavorites } from "@/store/favorites";
import { playChannel, setSize, usePlayer } from "@/store/player";
import CountryPlate from "./CountryPlate";

const label = (c: Channel) => {
  const kind = c.categories.slice(0, 2).join(" and ") || "television";
  return kind[0].toUpperCase() + kind.slice(1);
};

export default function ChannelCard({ channel }: { channel: Channel }) {
  const status = usePlayer((s) => (s.current?.id === channel.id ? s.status : null));
  const { ids, load, toggle } = useFavorites();
  useEffect(() => load(), [load]);
  const favorite = ids.includes(channel.id);
  const action = favorite ? `Remove ${channel.name} from your channels` : `Add ${channel.name} to your channels`;
  return (
    <article className={`panel flex min-w-0 items-center gap-3 p-3 ${status ? "border-needle" : "hover:border-line-strong"}`}>
      <button
        type="button"
        className={`key size-12 shrink-0 rounded-full p-0 ${status ? "key-on" : ""}`}
        aria-label={status && status !== "error" ? `Show ${channel.name}` : `Watch ${channel.name}`}
        onClick={() => (status && status !== "error" ? setSize("stage") : playChannel(channel))}
      >
        {status ? <Tv className="size-5" aria-hidden="true" /> : <Play className="size-5 translate-x-px" fill="currentColor" aria-hidden="true" />}
      </button>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold leading-snug">{channel.name}</h3>
        <p className="mt-0.5 flex items-center gap-2 text-sm text-muted">
          <CountryPlate code={channel.country} />
          <span className="truncate">{status === "error" ? "Not showing right now" : label(channel)}</span>
        </p>
      </div>
      <button type="button" onClick={() => toggle(channel.id)} aria-pressed={favorite} aria-label={action} title={action} className="key-flat shrink-0">
        <Heart className={`size-[1.15rem] ${favorite ? "text-needle" : ""}`} fill={favorite ? "currentColor" : "none"} aria-hidden="true" />
      </button>
    </article>
  );
}
