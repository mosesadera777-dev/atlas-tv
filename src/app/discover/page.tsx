import type { Metadata } from "next";
import { Suspense } from "react";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import Discover from "@/components/titles/Discover";
import { breadcrumbList } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { BOX_OFFICE } from "@/lib/shows";

const path = "/discover";
export const metadata: Metadata = pageMetadata({
  title: "Discover movies and TV shows",
  description: "What is trending, in cinemas and on television today. Search a title or an actor for ratings, trailers, cast, seasons and episodes.",
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "Discover", path },
];

export default function DiscoverPage() {
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-8 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Discover</h1>
        <p className="mt-5 text-lg leading-relaxed">What everybody is talking about: ratings, cast, seasons and when the next episode comes.</p>
      </header>
      <Suspense fallback={null}>
        <Discover boxOffice={BOX_OFFICE} />
      </Suspense>
    </div>
  );
}
