import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import Tickets from "@/components/Tickets";
import TopMovies from "@/components/titles/TopMovies";
import YearTop from "@/components/titles/YearTop";
import { breadcrumbList } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { BOX_OFFICE } from "@/lib/shows";

const path = "/box-office";
export const metadata: Metadata = pageMetadata({
  title: "Box office: the new films people want to see",
  description: "Films of the last three months in the order of how many people look them up, with their official trailers. Renewed every day.",
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "Box office", path },
];

export default function BoxOfficePage() {
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-10 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Box office</h1>
        <p className="mt-5 text-lg leading-relaxed">
          The films that earn most, and the new ones that most people are looking up this week. They run in cinemas and on paid services, so here you can watch their
          trailers. For whole films without paying, go to{" "}
          <Link href="/movies" className="link">
            Free movies
          </Link>
          , and for Netflix, HBO Max and the others to{" "}
          <Link href="/streaming" className="link">
            Streaming
          </Link>
          .
        </p>
      </header>
      <TopMovies initial={BOX_OFFICE} strict />
      <YearTop initial={BOX_OFFICE.year} />
      <h2 className="display mb-5 text-3xl sm:text-4xl">Most looked up</h2>
      <Tickets initial={BOX_OFFICE} />
      <p className="mt-3 max-w-[62ch] text-sm text-muted">
        Data from{" "}
        <a href="https://www.wikidata.org" target="_blank" rel="noopener" className="link">
          Wikidata
        </a>{" "}
        and the reading figures of Wikipedia, both free for everyone to use.
      </p>
    </div>
  );
}
