import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import BigLeagues from "@/components/BigLeagues";
import Breadcrumbs from "@/components/Breadcrumbs";
import CountryPlate from "@/components/CountryPlate";
import MatchRadios from "@/components/MatchRadios";
import FreeRights from "@/components/FreeRights";
import Fixtures from "@/components/Fixtures";
import JsonLd from "@/components/JsonLd";
import LeagueTable from "@/components/LeagueTable";
import VideoList from "@/components/VideoList";
import { LEAGUES, getLeague } from "@/content/leagues";
import { PREDICTOR_LEAGUES, predictorPath } from "@/content/predictor";
import { breadcrumbList, videoList } from "@/lib/jsonld";
import { isBig } from "@/lib/football";
import { clip, pageMetadata } from "@/lib/metadata";
import { fixturesOf, videosOf } from "@/lib/tv";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => LEAGUES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const league = getLeague((await params).slug);
  if (!league) return {};
  const whole = videosOf(league.slug).some((v) => v.match);
  return pageMetadata({
    title: isBig(league.slug) ? `${league.name}: scores, table and free highlights` : `${league.name}: free ${whole ? "matches and highlights" : "highlights"}`,
    description: clip(isBig(league.slug) ? `Scores, next matches, table and official highlights of the ${league.name}, free. ${league.about}` : `Watch ${league.name} on its official channel, free. ${league.about}`),
    path: `/league/${league.slug}`,
  });
}

export default async function LeaguePage({ params }: Props) {
  const league = getLeague((await params).slug);
  if (!league) notFound();
  const videos = videosOf(league.slug);
  const fixtures = fixturesOf(league.slug).slice(0, 60);
  const forecasts = PREDICTOR_LEAGUES.find((l) => l.league === league.slug);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Football", path: "/football" },
    { name: league.name, path: `/league/${league.slug}` },
  ];
  // The big leagues have a board with their matches, their videos and the table.
  const big = isBig(league.slug) ? league.slug : undefined;
  const aside = !big && (fixtures.length > 0 || league.data);
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs), videoList(videos.slice(0, 12))]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">{league.name}</h1>
        <p className="mt-5 text-lg leading-relaxed">{league.about}</p>
        <p className="mt-5 flex flex-wrap items-center gap-3">
          {league.country && <CountryPlate code={league.country} />}
          <a href={league.site} target="_blank" rel="noopener" className="key">
            Official site and broadcasters
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
          {forecasts && (
            <Link href={predictorPath(forecasts.slug)} className="key">
              Predictions
            </Link>
          )}
        </p>
      </header>
      {big && (
        <>
          <h2 className="sr-only">Matches</h2>
          <div className="mt-10">
            <BigLeagues only={big} plan={{ [big]: fixtures.slice(0, 40) }} />
          </div>
          <FreeRights only={big} />
          <MatchRadios only={big} />
          <h2 className="display mt-20 text-3xl sm:text-4xl">From the channels</h2>
        </>
      )}
      <div className={`${big ? "mt-6" : "mt-12"} grid gap-12 ${aside ? "lg:grid-cols-[minmax(0,1fr)_21rem]" : ""}`}>
        <section aria-labelledby="videos" className={`min-w-0 ${aside ? "lg:[&_article]:min-w-0" : ""}`}>
          <h2 id="videos" className="sr-only">
            Videos
          </h2>
          <VideoList initial={videos} source={`/api/videos/${league.slug}`} by="kind" />
        </section>
        {aside && (
          <aside className="space-y-10">
            <Fixtures fixtures={fixtures} />
            {league.data && <LeagueTable slug={league.slug} />}
          </aside>
        )}
      </div>
    </div>
  );
}
