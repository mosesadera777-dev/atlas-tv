import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import LeagueLinks from "@/components/LeagueLinks";
import VideoList from "@/components/VideoList";
import { BROADCASTERS, COMPETITIONS } from "@/content/leagues";
import { breadcrumbList } from "@/lib/jsonld";
import { MATCHES } from "@/lib/live";
import { pageMetadata } from "@/lib/metadata";
import { allMatches } from "@/lib/tv";

const path = "/football";
export const metadata: Metadata = pageMetadata({
  title: "Free football: official matches and highlights",
  description: `Whole matches, live broadcasts and highlights from the official channels of ${COMPETITIONS.length} leagues and federations, free and without an account.`,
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
      <header className="mb-10 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Free football</h1>
        <p className="mt-5 text-lg leading-relaxed">
          {COMPETITIONS.length} leagues and federations run channels that anyone may watch, and {BROADCASTERS.length} broadcasters show matches
          free in the countries they serve. Pick one, or start with the newest matches below.
        </p>
      </header>
      <LeagueLinks headingLevel={2} />
      <h2 className="display mb-6 mt-10 text-3xl sm:text-4xl">Newest matches</h2>
      <VideoList initial={allMatches().slice(0, 48)} source={MATCHES} by="region" />
    </div>
  );
}
