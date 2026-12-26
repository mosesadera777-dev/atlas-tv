"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { allChannels } from "@/lib/all-channels";
import type { Channel } from "@/lib/channel-rules";
import { getCountry, inSentence } from "@/lib/countries";
import { playChannel } from "@/store/player";
import ChannelGrid from "./ChannelGrid";
import CountryPlate from "./CountryPlate";

/** Browsers start sound only after a click, so the channel waits for one. */
export default function OneChannel() {
  const [state, setState] = useState<{ channel?: Channel; near: Channel[] } | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    allChannels().then(
      (all) => {
        const channel = all.find((c) => c.id === id);
        setState({ channel, near: channel ? all.filter((c) => c.country === channel.country) : [] });
        if (channel) document.title = `${channel.name} live | Atlas TV`;
      },
      () => setState({ near: [] })
    );
  }, []);
  if (!state) return <div className="panel h-40 animate-pulse" role="status" aria-label="Loading the channel" />;
  const { channel, near } = state;
  const country = channel && getCountry(channel.country);
  if (!channel || !country)
    return (
      <>
        <h1 className="display text-4xl sm:text-5xl">This channel is not here</h1>
        <p className="mt-5 text-lg text-muted">It may have left the air since the link was made.</p>
        <Link href="/channels" className="key key-main mt-6">
          See all channels
        </Link>
      </>
    );
  const others = near.filter((c) => c !== channel).slice(0, 9);
  return (
    <>
      <h1 className="display text-4xl sm:text-5xl lg:text-6xl">{channel.name}</h1>
      <p className="mt-4 flex items-center gap-3 text-lg text-muted">
        <CountryPlate code={country.code} />
        Live television from {inSentence(country)}
      </p>
      <button type="button" className="key key-main mt-6 min-h-12 px-6 text-base" onClick={() => playChannel(channel, "stage", near)}>
        <Play className="size-5" fill="currentColor" aria-hidden="true" />
        Watch now
      </button>
      {others.length > 0 && (
        <section className="mt-14">
          <h2 className="display mb-6 text-2xl">
            <Link href={`/country/${country.slug}`} className="hover:underline">
              More from {inSentence(country)}
            </Link>
          </h2>
          <ChannelGrid channels={others} list={near} />
        </section>
      )}
    </>
  );
}
