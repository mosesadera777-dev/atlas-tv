import type { Metadata } from "next";
import { Suspense } from "react";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import Streaming from "@/components/titles/Streaming";
import { breadcrumbList } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";

const path = "/streaming";
export const metadata: Metadata = pageMetadata({
  title: "What to watch on Netflix, HBO Max, Prime Video, Disney+ and Apple TV",
  description: "What people watch on the big streaming services, what is new there and what comes next, renewed every day.",
  path,
});
const crumbs = [
  { name: "Home", path: "/" },
  { name: "Streaming", path },
];

export default function StreamingPage() {
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-8 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">Streaming</h1>
        <p className="mt-5 text-lg leading-relaxed">What people watch on Netflix, HBO Max, Prime Video and the others, and what comes next.</p>
      </header>
      <Suspense fallback={null}>
        <Streaming />
      </Suspense>
    </div>
  );
}
