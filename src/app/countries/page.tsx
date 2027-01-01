import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import CountryJump from "@/components/CountryJump";
import JsonLd from "@/components/JsonLd";
import { CONTINENTS, COUNTRIES, regionsOf } from "@/lib/countries";
import { formatDate, formatNumber } from "@/lib/format";
import { breadcrumbList } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { CHANNELS, CHANNELS_AT, TV_COUNTRIES, openOf } from "@/lib/tv";

const path = "/countries";
export const metadata: Metadata = pageMetadata({
  title: "Live TV by country",
  description: `Free live television from ${TV_COUNTRIES.length} countries, each channel straight from its own broadcaster.`,
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "TV by country", path },
];

export default function CountriesPage() {
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end lg:gap-14">
        <div className="max-w-3xl">
          <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Live TV by country</h1>
          <p className="mt-5 text-lg leading-relaxed">
            {formatNumber(CHANNELS.length)} channels from {TV_COUNTRIES.length} countries, listed on {formatDate(CHANNELS_AT)}. The number
            beside each name is how many play everywhere. Where there is none, the page leads on to the neighbors and the radio.
          </p>
        </div>
        <CountryJump codes={COUNTRIES.map((c) => c.code)} />
      </header>
      {CONTINENTS.map((continent) => (
        <section key={continent} aria-labelledby={continent.toLowerCase()} className="mt-14 border-t border-line-strong pt-7">
          <h2 id={continent.toLowerCase()} className="display text-3xl">
            {continent}
          </h2>
          <ul className="mt-5 columns-1 gap-10 sm:columns-2 lg:columns-3">
            {regionsOf(continent)
              .flatMap((r) => r.countries)
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((c) => (
                <li key={c.code} className="break-inside-avoid border-b border-line">
                  <Link href={`/country/${c.slug}`} prefetch={false} className="group flex items-baseline gap-3 py-2">
                    <span className="min-w-0 flex-1 truncate font-medium group-hover:underline">{c.name}</span>
                    <span className="readout text-sm text-muted">{openOf(c.code).length}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
