import type { Metadata } from "next";
import OneChannel from "@/components/OneChannel";

/** Where shared links lead: /channel?id=… One page for all, so it is kept out of search engines. */
export const metadata: Metadata = { title: "Watch a channel", robots: { index: false } };

export default function ChannelPage() {
  return (
    <div className="shell min-h-[50vh] pt-8 sm:pt-12">
      <OneChannel />
    </div>
  );
}
