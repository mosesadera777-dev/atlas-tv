"use client";

import { useMemo } from "react";
import type { Channel } from "@/lib/channel-rules";
import { inOrder, plays } from "@/lib/main-stations";
import { useStations } from "@/lib/use-stations";
import ChannelGrid from "./ChannelGrid";

/** The channels of one country. What does not play for the visitor stands apart, at the end, and a visitor who is there sees that more plays. */
export default function CountryChannels({ name, channels }: { name: string; channels: Channel[] }) {
  const reception = useStations();
  const { good = [], rest = [] } = useMemo(() => {
    const [own, dark] = [reception?.country ?? "", new Set(reception?.dark)];
    return Object.groupBy(inOrder(channels, own, dark), (c) => (plays(c, own, dark) ? "good" : "rest"));
  }, [reception, channels]);
  return (
    <>
      <h2 className="sr-only">Channels</h2>
      {good.length > 0 && <ChannelGrid channels={good} />}
      {rest.length > 0 && (
        <section aria-labelledby="rest" className={good.length > 0 ? "mt-14" : ""}>
          <h2 id="rest" className="display text-2xl">
            Closed or off the air
          </h2>
          <p className="mb-5 mt-2 max-w-[62ch] text-muted">
            These open their picture only in {name}, or showed none in our last tests. Some of them may still play for you.
          </p>
          <ChannelGrid channels={rest} list={good.length > 0 ? good : rest} />
        </section>
      )}
    </>
  );
}
