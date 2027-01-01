import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Radio } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import ChannelGrid from "@/components/ChannelGrid";
import CountryChannels from "@/components/CountryChannels";
import CountryPlate from "@/components/CountryPlate";
import JsonLd from "@/components/JsonLd";
import LocalTime from "@/components/LocalTime";
import { RADIO_URL } from "@/config/site";
import { LEAGUES } from "@/content/leagues";
import { COUNTRIES, getCountryBySlug, inSentence, nearbyCountries } from "@/lib/countries";
import { breadcrumbList } from "@/lib/jsonld";
import { clip, pageMetadata } from "@/lib/metadata";
import { channelsOf, howMany, openOf } from "@/lib/tv";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => COUNTRIES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const country = getCountryBySlug((await params).slug);
  if (!country) return {};
  const channels = channelsOf(country.code);
  const place = inSentence(country);
  const live = openOf(country.code).some((c) => c.url || c.video || c.twitch);
  return pageMetadata({
    title: `${live ? "Live TV" : "TV"} from ${place}`,
    description: channels.length > 0 ? clip(`Free television from ${place}: ${howMany(channels)}. ${channels.slice(0, 5).map((c) => c.name).join(", ")}.`) : `Where to find television and radio from ${place}, and what its neighbors broadcast.`,
    path: `/country/${country.slug}`,
    hidden: channels.length === 0,
  });
}

export default async function CountryPage({ params }: Props) {
  const country = getCountryBySlug((await params).slug);
  if (!country) notFound();
  const channels = channelsOf(country.code);
  const leagues = LEAGUES.filter((l) => l.country === country.code);
  const near = nearbyCountries(country).filter((c) => openOf(c.code).length > 0);
  const place = inSentence(country);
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
          <p className="mt-4 max-w-[62ch] text-lg text-muted">
            {channels.length > 0 ? howMany(channels) : `We know of no broadcaster from ${place} that shows its television to everybody on the internet`}. In {country.capital.replace("'", "’")} it is{" "}
            <LocalTime timeZone={country.timeZone} detail />
          </p>
        </div>
        <CountryPlate code={country.code} large />
      </header>
      {channels.length > 0 && (
        <div className="mt-10">
          <CountryChannels name={place} channels={channels} />
        </div>
      )}
      {openOf(country.code).length === 0 && near.length > 0 && (
        <section aria-labelledby="neighbors" className={channels.length > 0 ? "mt-14" : "mt-10"}>
          <h2 id="neighbors" className="display text-2xl">
            On the air next door
          </h2>
          <div className="mt-5">
            <ChannelGrid channels={near.flatMap((c) => openOf(c.code).slice(0, near.length > 3 ? 1 : 2))} withCountry />
          </div>
        </section>
      )}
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
      <section className="mt-14">
        <h2 className="display text-2xl">Radio from here</h2>
        <p className="mt-4">
          <a href={`${RADIO_URL}/country/${country.slug}`} className="key">
            <Radio className="size-4" aria-hidden="true" />
            {country.name} at Atlas Radio
          </a>
        </p>
      </section>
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
