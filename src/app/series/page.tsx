import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import NewEpisodes from "@/components/NewEpisodes";
import SeriesList from "@/components/SeriesList";
import Poster, { POSTER_STRIP } from "@/components/titles/Poster";
import TopSeries from "@/components/titles/TopSeries";
import { count, formatNumber } from "@/lib/format";
import { breadcrumbList } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { CARDS, EPISODES, GUIDE } from "@/lib/shows";
import { seriesCards } from "@/lib/watch";
import { HERE } from "@/lib/watch-list";

const path = "/series";
export const metadata: Metadata = pageMetadata({
  title: "Free series: whole episodes from the channels that made them",
  description: `${CARDS.length} series with ${formatNumber(EPISODES)} whole episodes, free and without an account, and a guide to what is new on television and streaming this week.`,
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "Series", path },
];

export default function SeriesPage() {
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-10 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Series</h1>
        <p className="mt-5 text-lg leading-relaxed">
          {formatNumber(EPISODES)} whole episodes of {CARDS.length} series, from the broadcasters and producers who own them. When one episode
          ends, the next one starts.
        </p>
      </header>
      <section aria-labelledby="whole" className="mb-16">
        <h2 id="whole" className="display text-3xl sm:text-4xl">
          Series and shows to watch here
        </h2>
        <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">Whole episodes, free, with the story, cast and rating of each series.</p>
        <div className={POSTER_STRIP} tabIndex={0} role="group" aria-label="Series and shows to watch here">
          {seriesCards(HERE.series).map(({ card, episodes }) => (
            <Poster key={card.id} title={card} note={`${count(episodes, "episode")} here`} />
          ))}
        </div>
      </section>
      <section aria-labelledby="now" className="mb-16">
        <h2 id="now" className="display text-3xl sm:text-4xl">
          Showing now
        </h2>
        <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">The series that most people follow at the moment, with episodes, dates and where to watch them.</p>
        <TopSeries />
      </section>
      <h2 className="display mb-6 text-3xl sm:text-4xl">Free, whole episodes</h2>
      <SeriesList initial={CARDS.slice(0, 12)} total={CARDS.length} />
      <section aria-labelledby="new" className="mt-20">
        <h2 id="new" className="display text-3xl sm:text-4xl">
          New today
        </h2>
        <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
          What has a new episode on television and streaming services, and where.{" "}
          <Link href="/series/new" className="link">
            See the whole week
          </Link>
        </p>
        <NewEpisodes initial={GUIDE.episodes} short />
      </section>
    </div>
  );
}
