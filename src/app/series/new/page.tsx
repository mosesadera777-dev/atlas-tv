import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import NewEpisodes from "@/components/NewEpisodes";
import { breadcrumbList } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { GUIDE } from "@/lib/shows";

const path = "/series/new";
export const metadata: Metadata = pageMetadata({
  title: "New episodes this week, and where they are shown",
  description: "Which series have new episodes or a new season this week, day by day, with the channel or streaming service that shows them.",
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "Series", path: "/series" },
  { name: "Air schedule", path },
];

export default function NewPage() {
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-8 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Air schedule</h1>
        <p className="mt-5 text-lg leading-relaxed">Series with a new episode today and in the next days, the best-known first, and the channel or service that shows it.</p>
      </header>
      <NewEpisodes initial={GUIDE.episodes} />
    </div>
  );
}
