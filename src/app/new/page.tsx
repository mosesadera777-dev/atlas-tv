import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import InDemand from "@/components/InDemand";
import JsonLd from "@/components/JsonLd";
import { breadcrumbList } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { DEMAND } from "@/lib/shows";

const path = "/new";
export const metadata: Metadata = pageMetadata({
  title: "New episodes and movies in demand, whole and free",
  description: "The newest whole episodes and movies that many people are watching, from their owners’ own channels, renewed twice a day.",
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "New", path },
];

export default function NewPage() {
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-10 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">In demand now</h1>
        <p className="mt-5 text-lg leading-relaxed">
          New episodes and movies that many people are watching, whole and free, from the channels that own them. Renewed twice a day.
        </p>
      </header>
      <InDemand initial={DEMAND} />
    </div>
  );
}
