import type { Metadata } from "next";
import { Suspense } from "react";
import TitleView, { TitleShape } from "@/components/titles/TitleView";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = {
  ...pageMetadata({ title: "Movies and TV shows", description: "Trailer, cast, seasons and ratings of one film or series.", path: "/title" }),
  // One address for every title: nothing that a search engine could list.
  robots: { index: false },
};

export default function TitlePage() {
  return (
    <Suspense fallback={<TitleShape />}>
      <TitleView />
    </Suspense>
  );
}
