"use client";

import type { Channel } from "@/lib/channel-rules";
import ChannelCard from "./ChannelCard";

/** `list` is everything the player steps through, when that is more than is shown. */
export default function ChannelGrid({ channels, list = channels, withCountry }: { channels: Channel[]; list?: Channel[]; withCountry?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {channels.map((c) => (
        <ChannelCard key={c.id} channel={c} list={list} withCountry={withCountry} />
      ))}
    </div>
  );
}
