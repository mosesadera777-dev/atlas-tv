import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import ChannelGrid from "@/components/ChannelGrid";
import FilmList from "@/components/FilmList";
import JsonLd from "@/components/JsonLd";
import LiveFilms from "@/components/LiveFilms";
import RoomCard from "@/components/RoomCard";
import { FreeStrip } from "@/components/titles/FreeElsewhere";
import WholeFilms from "@/components/titles/WholeFilms";
import trailers from "@/data/trailers.json";
import { mostWatched, type LiveFilm } from "@/lib/cinema";
import { formatNumber } from "@/lib/format";
import { breadcrumbList } from "@/lib/jsonld";
import { getKind } from "@/lib/kinds";
import { pageMetadata } from "@/lib/metadata";
import { ALL_FILMS, OPEN_ROOMS } from "@/lib/movies";
import { channelsOfKind } from "@/lib/tv-choices";
import { HERE } from "@/lib/watch-list";

const path = "/movies";
export const metadata: Metadata = pageMetadata({
  title: "Free movies: a cinema that never closes",
  description: `${OPEN_ROOMS.length} cinema rooms where a film is always running, and ${formatNumber(ALL_FILMS.length)} free films to start whenever you like, all from the companies that own them.`,
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "Movies", path },
];

export default function MoviesPage() {
  const channels = channelsOfKind(getKind("movies")!);
  const posters = HERE.films.filter((f) => f.room !== "shorts");
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-10 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Free movies</h1>
        <p className="mt-5 text-lg leading-relaxed">
          Pick one of {formatNumber(ALL_FILMS.length)} whole films and start at the beginning. Or{" "}
          <a href="#rooms" className="link">
            walk into a room
          </a>{" "}
          where a film is running right now, and see the same scene as everybody else, like on television.
        </p>
      </header>
      <section aria-labelledby="posters">
        <h2 id="posters" className="display text-3xl sm:text-4xl">
          Whole movies to watch here
        </h2>
        <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">Each with its story, cast and rating. Open one and press “Watch the whole film”.</p>
        <WholeFilms initial={posters.slice(0, 18)} total={posters.length} />
      </section>
      <FreeStrip />
      <section aria-labelledby="films" className="mt-16">
        <h2 id="films" className="display text-3xl sm:text-4xl">
          All free movies
        </h2>
        <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">Every film we have, also those that no film list knows. The most watched on YouTube come first, with something from every owner near the top.</p>
        <FilmList initial={mostWatched(ALL_FILMS).slice(0, 12)} total={ALL_FILMS.length} what="films" />
      </section>
      <section aria-labelledby="rooms" className="mt-16">
        <h2 id="rooms" className="display mb-6 scroll-mt-24 text-3xl sm:text-4xl">
          Running now
        </h2>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[30rem]:grid-cols-2 lg:grid-cols-3">
          {OPEN_ROOMS.map((r) => (
            <RoomCard key={r.slug} room={r} href={`/movies/${r.slug}`} />
          ))}
        </div>
        <p className="mt-4 text-sm text-muted">Times are yours. YouTube may show advertisements, and then you are a little behind the others.</p>
      </section>
      <section aria-labelledby="channels" className="mt-16">
        <h2 id="channels" className="display text-3xl sm:text-4xl">
          Live movie channels
        </h2>
        <p className="mt-3 max-w-[62ch] leading-relaxed text-muted">Straight from broadcasters and studios. There are few, because most film channels are paid.</p>
        <LiveFilms initial={trailers.live as LiveFilm[]} />
        {channels.length > 0 && (
          <div className="mt-3">
            <ChannelGrid channels={channels} withCountry />
          </div>
        )}
      </section>
      <p className="mt-12">
        <Link href="/trailers" className="link">
          See the newest trailers
        </Link>{" "}
        or{" "}
        <Link href="/box-office" className="link">
          what is in demand at the box office
        </Link>
      </p>
    </div>
  );
}
