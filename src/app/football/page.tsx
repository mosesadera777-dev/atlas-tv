import type { Metadata } from "next";
import Link from "next/link";
import BigLeagues from "@/components/BigLeagues";
import Breadcrumbs from "@/components/Breadcrumbs";
import Broadcasters from "@/components/Broadcasters";
import FreeRights from "@/components/FreeRights";
import JsonLd from "@/components/JsonLd";
import LeagueLinks from "@/components/LeagueLinks";
import LiveBoard from "@/components/LiveBoard";
import MatchRadios from "@/components/MatchRadios";
import MatchGuide from "@/components/MatchGuide";
import VideoList from "@/components/VideoList";
import { BROADCASTERS, COMPETITIONS } from "@/content/leagues";
import { breadcrumbList } from "@/lib/jsonld";
import { MATCHES } from "@/lib/live";
import { pageMetadata } from "@/lib/metadata";
import { allMatches, bigPlan } from "@/lib/tv";

const path = "/football";
export const metadata: Metadata = pageMetadata({
  title: "Football: Premier League, LALIGA, Serie A and more, free",
  description: `Scores, matches and official highlights of the Premier League, LALIGA, Serie A, Bundesliga, Ligue 1 and Champions League, and live matches of ${COMPETITIONS.length} leagues and federations. Free.`,
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "Football", path },
];

export default function FootballPage() {
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-8 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Football</h1>
        <p className="mt-5 text-lg leading-relaxed">
          The big leagues first: scores, the next matches, and the official videos of every match we can find. Below, live matches from {COMPETITIONS.length}{" "}
          leagues and federations.
        </p>
      </header>
      <h2 className="sr-only">The big leagues</h2>
      <BigLeagues plan={bigPlan(20)} />
      <section aria-labelledby="live" className="mt-20">
        <h2 id="live" className="display scroll-mt-24 text-3xl sm:text-4xl">
          Live here now
        </h2>
        <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
          Whole matches on the air at this moment, from every league, free in your country.{" "}
          <Link href="/live" className="link">
            See all live football
          </Link>
        </p>
        <LiveBoard short />
      </section>
      <FreeRights />
      <MatchRadios />
      <section aria-labelledby="broadcasters" className="mt-20">
        <h2 id="broadcasters" className="display scroll-mt-24 text-3xl sm:text-4xl">
          DAZN, Sky Sports, ESPN and more
        </h2>
        <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
          The big sports broadcasters sell most of their matches. What they give away on their own official channels plays here: highlights in many
          languages, and from some of them whole live matches. Each opens its videos only in certain countries, and we leave out those closed in yours.
        </p>
        <Broadcasters />
      </section>
      <MatchGuide short />
      <h2 className="display mb-6 mt-20 text-3xl sm:text-4xl">Whole matches, all leagues</h2>
      <VideoList initial={allMatches().slice(0, 48)} source={MATCHES} by="region" />
      <h2 className="display mb-3 mt-20 text-3xl sm:text-4xl">Every league</h2>
      <p className="mb-6 max-w-[62ch] leading-relaxed text-muted">
        {COMPETITIONS.length} leagues and federations with a channel of their own, and {BROADCASTERS.length} broadcasters that show matches or highlights free in the
        countries they serve.
      </p>
      <LeagueLinks />
    </div>
  );
}
