import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import FilmList from "@/components/FilmList";
import JsonLd from "@/components/JsonLd";
import Programme from "@/components/Programme";
import { MAKERS, ROOMS } from "@/content/film-makers";
import { breadcrumbList } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { TRAILERS } from "@/lib/movies";

const path = "/trailers";
const studios = MAKERS.filter((m) => m.shows === "trailers").length;
export const metadata: Metadata = pageMetadata({
  title: "New movie trailers, from the studios themselves",
  description: `The newest trailers from ${studios} studios, renewed every day: Warner, Universal, Sony, Netflix, A24, Yash Raj Films, FilmOne and more.`,
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "Trailers", path },
];

export default function TrailersPage() {
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-8 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">New trailers</h1>
        <p className="mt-5 text-lg leading-relaxed">
          From the official channels of {studios} studios, from Hollywood to Mumbai and Lagos. We look for new ones every day.
        </p>
      </header>
      <FilmList initial={TRAILERS.slice(0, 12)} total={TRAILERS.length} what="trailers" />
      <section aria-labelledby="room" className="mt-16">
        <h2 id="room" className="display text-3xl sm:text-4xl">
          One after the other
        </h2>
        <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">A room that plays nothing but trailers, all day long.</p>
        <Programme room={ROOMS.find((r) => r.slug === "trailers")!} />
      </section>
    </div>
  );
}
