import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import FilmList from "@/components/FilmList";
import HotTrailers from "@/components/HotTrailers";
import JsonLd from "@/components/JsonLd";
import Programme from "@/components/Programme";
import { MAKERS, ROOMS } from "@/content/film-makers";
import { breadcrumbList } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { TRAILERS } from "@/lib/movies";
import { BOX_OFFICE } from "@/lib/shows";

const path = "/trailers";
const studios = MAKERS.filter((m) => m.shows === "trailers").length;
export const metadata: Metadata = pageMetadata({
  title: "New movie and series trailers",
  description: `The trailers most people watch now, and the newest from ${studios} studios, renewed every day: Warner, Universal, Sony, Netflix, A24, Yash Raj Films, FilmOne and more.`,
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
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Trailers</h1>
        <p className="mt-5 text-lg leading-relaxed">
          The ones most people watch now, and the newest from the official channels of {studios} studios, from Hollywood to Mumbai and Lagos. We
          look for new ones every day.
        </p>
      </header>
      <HotTrailers initial={BOX_OFFICE.hot ?? []} />
      <h2 className="display mb-5 text-3xl sm:text-4xl">New from the studios</h2>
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
