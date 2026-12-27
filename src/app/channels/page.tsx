import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import ChannelBrowser from "@/components/ChannelBrowser";
import JsonLd from "@/components/JsonLd";
import { formatDate, formatNumber } from "@/lib/format";
import { breadcrumbList } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { CHANNELS, CHANNELS_AT, TV_COUNTRIES } from "@/lib/tv";
import { CHOICES, FEATURED, LIVE_KINDS, TOP_COUNTRIES } from "@/lib/tv-choices";

const path = "/channels";
export const metadata: Metadata = pageMetadata({
  title: "Live TV channels",
  description: `Watch ${CHANNELS.length} free TV channels live from ${TV_COUNTRIES.length} countries. Search by name, country, kind and language.`,
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "Live TV", path },
];

export default function ChannelsPage() {
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-10 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Live TV</h1>
        <p className="mt-5 text-lg leading-relaxed">
          {formatNumber(CHANNELS.length)} channels from {TV_COUNTRIES.length} countries, each straight from its own broadcaster. Pick one,
          then go on with the arrows in the player, like on a remote control. {formatNumber(CHANNELS.filter((c) => c.home).length)} of them play only in their own country, and say so.{" "}
          {formatNumber(CHANNELS.filter((c) => c.part).length)} are on the air for some hours a day, and show their newest broadcast in between.
        </p>
      </header>
      <ChannelBrowser initial={FEATURED.slice(0, 24)} total={CHANNELS.length} choices={CHOICES} top={TOP_COUNTRIES} />
      <section aria-labelledby="kinds" className="mt-16">
        <h2 id="kinds" className="display text-2xl">
          By kind
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {LIVE_KINDS.map((k) => (
            <li key={k.slug}>
              <Link href={`/kind/${k.slug}`} className="key">
                {k.name}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/countries" className="key">
              All countries
            </Link>
          </li>
        </ul>
      </section>
      <p className="mt-10 max-w-[62ch] text-sm leading-relaxed text-muted">
        Every channel was tried on {formatDate(CHANNELS_AT)}. Some broadcasters block their picture in certain countries or stop at night. If
        one does not start, the next is one key away.
      </p>
    </div>
  );
}
