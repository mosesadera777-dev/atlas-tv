"use client";

import { useMemo } from "react";
import type { Channel } from "@/lib/channel-rules";
import { byStanding } from "@/lib/main-stations";
import { useStations } from "@/lib/use-stations";
import ChannelGrid from "./ChannelGrid";

/** The channels of one country. A visitor who is there sees those that play only there among the others, not at the end. */
export default function CountryChannels({ code, channels }: { code: string; channels: Channel[] }) {
  const own = useStations()?.country;
  const list = useMemo(() => (own === code ? channels.toSorted(byStanding(own)) : channels), [own, code, channels]);
  return <ChannelGrid channels={list} />;
}
