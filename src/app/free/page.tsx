import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import FreeElsewhere from "@/components/titles/FreeElsewhere";
import { breadcrumbList } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";

const path = "/free";
export const metadata: Metadata = pageMetadata({
  title: "Movies and series that are free on other services",
  description: "Well-known movies and series that legal services such as Tubi, Pluto TV and Plex show without payment in your country, with a link to each.",
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "Free elsewhere", path },
];

export default function FreePage() {
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-10 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Free elsewhere</h1>
        <p className="mt-5 text-lg leading-relaxed">
          Well-known movies and series that legal services show without payment in your country. Open one to see its trailer and go to the service. What plays on this site is under{" "}
          <Link href="/movies" className="link">
            Movies
          </Link>{" "}
          and{" "}
          <Link href="/series" className="link">
            Series
          </Link>
          .
        </p>
      </header>
      <FreeElsewhere />
    </div>
  );
}
