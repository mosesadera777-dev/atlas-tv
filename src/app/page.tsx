import type { Metadata } from "next";
import Link from "next/link";
import BigLeagues from "@/components/BigLeagues";
import InDemand from "@/components/InDemand";
import Hero from "@/components/hero/Hero";
import JsonLd from "@/components/JsonLd";
import LeagueLinks from "@/components/LeagueLinks";
import LiveBoard from "@/components/LiveBoard";
import MatchGuide from "@/components/MatchGuide";
import NewTrailers from "@/components/NewTrailers";
import SeriesList from "@/components/SeriesList";
import { FreeStrip } from "@/components/titles/FreeElsewhere";
import Poster, { POSTER_STRIP } from "@/components/titles/Poster";
import TopMovies from "@/components/titles/TopMovies";
import TopSeries from "@/components/titles/TopSeries";
import RoomCard from "@/components/RoomCard";
import QuestionList from "@/components/QuestionList";
import VideoList from "@/components/VideoList";
import Stations from "@/components/Stations";
import ChannelBrowser from "@/components/ChannelBrowser";
import { PREDICTOR_LEAGUES } from "@/content/predictor";
import { SITE_DESCRIPTION, SITE_NAME } from "@/config/site";
import { HOME_QUESTIONS } from "@/content/questions";
import { count, formatNumber } from "@/lib/format";
import { website } from "@/lib/jsonld";
import { MATCHES } from "@/lib/live";
import { pageMetadata } from "@/lib/metadata";
import { CHANNELS, TV_COUNTRIES, allMatches, bigPlan } from "@/lib/tv";
import { CARDS, BOX_OFFICE, DEMAND } from "@/lib/shows";
import { runs } from "@/lib/cinema";
import { ALL_FILMS, OPEN_ROOMS, TRAILERS } from "@/lib/movies";
import { CHOICES, FEATURED, TOP_COUNTRIES } from "@/lib/tv-choices";
import { filmCard, seriesCards } from "@/lib/watch";
import { HERE } from "@/lib/watch-list";

const title = `${SITE_NAME}: live TV, free movies and football on one dial`;
export const metadata: Metadata = { ...pageMetadata({ title, description: SITE_DESCRIPTION, path: "/" }), title: { absolute: title } };

export default function Home() {
  return (
    <>
      <JsonLd graph={[website()]} />
      <Hero />
      <div className="shell">
        <section aria-labelledby="top" className="mt-16">
          <h2 id="top" className="display scroll-mt-24 text-3xl sm:text-4xl">
            Movies showing now
          </h2>
          <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
            The top films of the box office, with trailers and where to watch them.{" "}
            <Link href="/box-office" className="link">
              See the box office
            </Link>
            , or what is on{" "}
            <Link href="/streaming" className="link">
              Netflix, HBO Max and Prime Video
            </Link>
          </p>
          <TopMovies initial={BOX_OFFICE} />
        </section>
        <section aria-labelledby="series" className="mt-20">
          <h2 id="series" className="display scroll-mt-24 text-3xl sm:text-4xl">
            Series showing now
          </h2>
          <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
            The series that most people follow at the moment, with episodes, dates and where to watch them.{" "}
            <Link href="/series/new" className="link">
              See the week
            </Link>
          </p>
          <TopSeries />
        </section>
        <section aria-labelledby="football" className="mt-20">
          <h2 id="football" className="display scroll-mt-24 text-3xl sm:text-4xl">
            Football: the big leagues
          </h2>
          <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
            Premier League, LALIGA, Serie A, Bundesliga, Ligue 1 and Champions League: scores, the next matches, and official highlights to play right here.{" "}
            <Link href="/football" className="link">
              See all football
            </Link>
          </p>
          <BigLeagues short plan={bigPlan(6)} />
        </section>
        <section aria-labelledby="tv" className="mt-20">
          <h2 id="tv" className="display scroll-mt-24 text-3xl sm:text-4xl">
            Live TV
          </h2>
          <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
            {formatNumber(CHANNELS.length)} channels from {TV_COUNTRIES.length} countries, each straight from its broadcaster. Pick a country and press play.{" "}
            <Link href="/channels" className="link">
              See all channels
            </Link>
          </p>
          <ChannelBrowser initial={FEATURED.slice(0, 9)} total={CHANNELS.length} choices={CHOICES} top={TOP_COUNTRIES} page={9} />
        </section>
        <section aria-labelledby="demand" className="mt-20">
          <h2 id="demand" className="display scroll-mt-24 text-3xl sm:text-4xl">
            New and in demand
          </h2>
          <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
            New episodes and movies that many people are watching, whole and free.{" "}
            <Link href="/new" className="link">
              See everything new
            </Link>
          </p>
          <InDemand initial={DEMAND} short />
        </section>
        <section aria-labelledby="free" className="mt-20">
          <h2 id="free" className="display scroll-mt-24 text-3xl sm:text-4xl">
            Whole movies, free
          </h2>
          <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
            Watch them right here from beginning to end, the most watched first.{" "}
            <Link href="/movies" className="link">
              See all {formatNumber(ALL_FILMS.length)}
            </Link>
          </p>
          <div className={POSTER_STRIP} tabIndex={0} role="group" aria-label="Whole movies, free">
            {HERE.films
              .filter((f) => f.room !== "shorts")
              .slice(0, 18)
              .map((f) => (
                <Poster key={f.id} title={filmCard(f)} note={runs(f.seconds)} />
              ))}
          </div>
        </section>
        <FreeStrip />
        <section aria-labelledby="free-series" className="mt-20">
          <h2 id="free-series" className="display scroll-mt-24 text-3xl sm:text-4xl">
            Whole series and shows, free
          </h2>
          <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
            Whole episodes from the channels that made them.{" "}
            <Link href="/series" className="link">
              See all series
            </Link>
            , or{" "}
            <Link href="/series/new" className="link">
              what is new this week
            </Link>
          </p>
          <div className={`${POSTER_STRIP} mb-6`} tabIndex={0} role="group" aria-label="Whole series and shows, free">
            {seriesCards(HERE.series).map(({ card, episodes }) => (
              <Poster key={card.id} title={card} note={`${count(episodes, "episode")} here`} />
            ))}
          </div>
          <SeriesList initial={CARDS.slice(0, 6)} total={CARDS.length} search={false} />
        </section>
        <section aria-labelledby="movies" className="mt-20">
          <h2 id="movies" className="display scroll-mt-24 text-3xl sm:text-4xl">
            Movies running now
          </h2>
          <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
            Walk in at any time: everybody in a room sees the same scene. Or{" "}
            <Link href="/movies" className="link">
              pick a film
            </Link>{" "}
            and start at the beginning.
          </p>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[30rem]:grid-cols-2 lg:grid-cols-3">
            {OPEN_ROOMS.map((r) => (
              <RoomCard key={r.slug} room={r} href={`/movies/${r.slug}`} />
            ))}
          </div>
        </section>
        <section aria-labelledby="trailers" className="mt-20">
          <h2 id="trailers" className="display scroll-mt-24 text-3xl sm:text-4xl">
            New trailers
          </h2>
          <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
            From the studios themselves, renewed every day.{" "}
            <Link href="/trailers" className="link">
              See all trailers
            </Link>
          </p>
          <NewTrailers initial={TRAILERS.slice(0, 6)} />
        </section>
        <section aria-labelledby="live" className="mt-20">
          <h2 id="live" className="display scroll-mt-24 text-3xl sm:text-4xl">
            Live matches
          </h2>
          <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">Real matches on the air at this moment, free in your country.</p>
          <LiveBoard short />
        </section>
        <MatchGuide short />
        <Stations />
        <section aria-labelledby="predictor" className="panel mt-16 flex flex-wrap items-center gap-x-10 gap-y-5 p-6 sm:p-8">
          <div className="min-w-0 flex-1 basis-80">
            <h2 id="predictor" className="display text-3xl sm:text-4xl">
              Who will win?
            </h2>
            <p className="mt-3 max-w-[62ch] leading-relaxed text-muted">
              The chance of a win, a draw and each score in {PREDICTOR_LEAGUES.length} leagues, worked out from three seasons of results. We
              also show how often it is right.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/predictor" className="key key-main">
              See the predictions
            </Link>
            <Link href="/predictor/jackpot" className="key">
              Jackpot sheet
            </Link>
          </div>
        </section>
        <section aria-labelledby="matches" className="mt-20 scroll-mt-24">
          <h2 id="matches" className="display scroll-mt-24 text-3xl sm:text-4xl">
            Matches to watch
          </h2>
          <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
            Whole matches, posted by the leagues themselves. The newest come first.
          </p>
          <VideoList initial={allMatches().slice(0, 48)} source={MATCHES} by="region" />
        </section>
        <section aria-labelledby="leagues" className="mt-24">
          <h2 id="leagues" className="display mb-6 text-3xl sm:text-4xl">
            Every league
          </h2>
          <LeagueLinks />
        </section>
        <QuestionList className="mt-24" title="Good to know" questions={HOME_QUESTIONS} />
      </div>
    </>
  );
}
