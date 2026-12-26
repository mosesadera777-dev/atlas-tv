import type { Metadata } from "next";
import Link from "next/link";
import Hero from "@/components/hero/Hero";
import JsonLd from "@/components/JsonLd";
import LeagueLinks from "@/components/LeagueLinks";
import LiveBoard from "@/components/LiveBoard";
import MatchGuide from "@/components/MatchGuide";
import QuestionList from "@/components/QuestionList";
import VideoList from "@/components/VideoList";
import Stations from "@/components/Stations";
import YourChannels from "@/components/YourChannels";
import { PREDICTOR_LEAGUES } from "@/content/predictor";
import { SITE_DESCRIPTION, SITE_NAME } from "@/config/site";
import { HOME_QUESTIONS } from "@/content/questions";
import { formatNumber } from "@/lib/format";
import { website } from "@/lib/jsonld";
import { MATCHES } from "@/lib/live";
import { pageMetadata } from "@/lib/metadata";
import { CHANNELS, TV_COUNTRIES, allMatches } from "@/lib/tv";

const title = `${SITE_NAME}: free football and live TV on one dial`;
export const metadata: Metadata = { ...pageMetadata({ title, description: SITE_DESCRIPTION, path: "/" }), title: { absolute: title } };

export default function Home() {
  return (
    <>
      <JsonLd graph={[website()]} />
      <Hero />
      <div className="shell">
        <YourChannels />
        <section aria-labelledby="live" className="mt-20">
          <h2 id="live" className="display scroll-mt-24 text-3xl sm:text-4xl">
            Live now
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
        <section aria-labelledby="dial" className="mt-20 max-w-[68ch]">
          <h2 id="dial" className="display text-3xl sm:text-4xl">
            Television from everywhere
          </h2>
          <p className="mt-4 leading-relaxed">
            Old receivers had the names of cities printed on the glass. On the dial above they carry pictures: turn the needle to a
            capital and watch what is on there. There are {formatNumber(CHANNELS.length)} channels from {TV_COUNTRIES.length} countries, each
            coming straight from its broadcaster.{" "}
            <Link href="/countries" className="link">
              See them by country
            </Link>
            .
          </p>
        </section>
        <QuestionList className="mt-24" title="Good to know" questions={HOME_QUESTIONS} />
      </div>
    </>
  );
}
