"use client";

import { Play, Tv } from "lucide-react";
import { reachOf, type Channel } from "@/lib/channel-rules";
import { getCountry } from "@/lib/countries";
import { kindsOf } from "@/lib/kinds";
import { playChannel, setSize, usePlayer } from "@/store/player";
import CountryPlate from "./CountryPlate";
import FavoriteButton from "./FavoriteButton";

/** `list` is where the channel stands, so that the player can go on to the next one. */
export default function ChannelCard({ channel, list, withCountry }: { channel: Channel; list?: Channel[]; withCountry?: boolean }) {
  const status = usePlayer((s) => (s.current?.id === channel.id ? s.status : null));
  const on = status && status !== "error";
  const kind = kindsOf(channel)[0]?.name;
  const shows = ["", channel.part ? "some hours" : "newest programs", "often off the air", "home country only"][reachOf(channel)];
  const about = [withCountry && getCountry(channel.country)?.name, kind, shows, (!channel.url || shows === "newest programs") && (channel.twitch ? "Twitch" : "YouTube")].filter(Boolean).join(", ");
  return (
    <article className={`panel flex min-w-0 items-center gap-3 p-3 ${status ? "border-needle" : "hover:border-line-strong"}`}>
      <button
        type="button"
        className={`key size-12 shrink-0 rounded-full p-0 ${status ? "key-on" : ""}`}
        aria-label={on ? `Show ${channel.name}` : `Watch ${channel.name}`}
        onClick={() => (on ? setSize("stage") : playChannel(channel, "stage", list))}
      >
        {status ? <Tv className="size-5" aria-hidden="true" /> : <Play className="size-5 translate-x-px" fill="currentColor" aria-hidden="true" />}
      </button>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold leading-snug">{channel.name}</h3>
        <p className="mt-0.5 flex items-center gap-2 text-sm text-muted">
          <CountryPlate code={channel.country} />
          <span className="truncate">{status === "error" ? "Not showing right now" : about}</span>
        </p>
      </div>
      <FavoriteButton id={channel.id} name={channel.name} />
    </article>
  );
}
