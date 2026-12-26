import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import ChannelCard from "@/components/ChannelCard";
import CountryPlate from "@/components/CountryPlate";
import JsonLd from "@/components/JsonLd";
import LocalTime from "@/components/LocalTime";
import { LEAGUES } from "@/content/leagues";
import { getCountryBySlug, inSentence, nearbyCountries } from "@/lib/countries";
import { count } from "@/lib/format";
import { breadcrumbList } from "@/lib/jsonld";
import { clip, pageMetadata } from "@/lib/metadata";
import { TV_COUNTRIES, channelsOf } from "@/lib/tv";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => TV_COUNTRIES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const country = getCountryBySlug((await params).slug);
  if (!country) return {};
  const channels = channelsOf(country.code);
  return pageMetadata({
    title: `Live TV from ${inSentence(country)}`,
    description: clip(`Watch ${count(channels.length, "free channel")} from ${inSentence(country)} live: ${channels.slice(0, 5).map((c) => c.name).join(", ")}.`),
    path: `/country/${country.slug}`,
  });
}

export default async function CountryPage({ params }: Props) {
  const country = getCountryBySlug((await params).slug);
  if (!country) notFound();
  const channels = channelsOf(country.code);
  if (channels.length === 0) notFound();
  const leagues = LEAGUES.filter((l) => l.country === country.code);
  const near = nearbyCountries(country).filter((c) => channelsOf(c.code).length > 0);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "TV by country", path: "/countries" },
    { name: country.name, path: `/country/${country.slug}` },
  ];
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="display text-4xl sm:text-5xl lg:text-6xl">{country.name}</h1>
          <p className="mt-4 text-lg text-muted">
            {count(channels.length, "live channel")}. In {country.capital.replace("'", "’")} it is <LocalTime timeZone={country.timeZone} detail />
          </p>
        </div>
        <CountryPlate code={country.code} large />
      </header>
      <h2 className="sr-only">Channels</h2>
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {channels.map((c) => (
          <ChannelCard key={c.id} channel={c} />
        ))}
      </div>
      {leagues.length > 0 && (
        <section className="mt-14">
          <h2 className="display text-2xl">Football from here</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {leagues.map((l) => (
              <li key={l.slug}>
                <Link href={`/league/${l.slug}`} className="key">
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {near.length > 0 && (
        <section className="mt-14">
          <h2 className="display text-2xl">Nearby</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {near.map((c) => (
              <li key={c.code}>
                <Link href={`/country/${c.slug}`} className="key">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
