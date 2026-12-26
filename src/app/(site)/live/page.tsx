import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import LiveBoard from "@/components/LiveBoard";
import MatchGuide from "@/components/MatchGuide";
import Stations from "@/components/Stations";
import VideoList from "@/components/VideoList";
import { breadcrumbList } from "@/lib/jsonld";
import { MATCHES } from "@/lib/live";
import { pageMetadata } from "@/lib/metadata";
import { allMatches } from "@/lib/tv";

const path = "/live";
export const metadata: Metadata = pageMetadata({
  title: "Live football now",
  description: "Football matches that are live right now, free and official, and the ones that start in the next seven days.",
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "Live", path },
];

export default function LivePage() {
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-10 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Live now</h1>
        <p className="mt-5 text-lg leading-relaxed">
          Real matches, broadcast free by the leagues and their broadcasters. You see the ones that are open in your country.
        </p>
      </header>
      <LiveBoard />
      <MatchGuide />
      <Stations />
      <h2 className="display mb-6 mt-16 text-3xl sm:text-4xl">Missed one? Watch it whole</h2>
      <VideoList initial={allMatches().slice(0, 48)} source={MATCHES} by="region" />
    </div>
  );
}
