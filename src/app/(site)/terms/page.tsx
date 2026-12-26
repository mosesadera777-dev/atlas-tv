import type { Metadata } from "next";
import TextPage from "@/components/site/TextPage";
import { PAGES_UPDATED } from "@/config/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Terms",
  description: "The rules for using Atlas TV: what it offers, what it cannot promise, and what belongs to others.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <TextPage title="Terms" path="/terms" updated={PAGES_UPDATED} lead="Atlas TV is a free guide. These are the few things to know about using it.">
      <h2>What we offer</h2>
      <p>
        Links to videos and live channels that other people publish, and a player that shows them. We do not store, record or pass on any
        of it.
      </p>
      <h2>Other people’s services</h2>
      <p>
        Football videos play in YouTube’s player, so the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a> apply to
        them. TV channels come from their broadcasters, some of them in Dailymotion’s player, under those services’ own rules.
      </p>
      <h2>No promises</h2>
      <p>
        Matches get moved, channels go off the air, and rights differ from country to country. We cannot promise that something listed here
        will play for you, or that a fixture is up to date.
      </p>
      <h2>Fair use of the site</h2>
      <p>Do not try to break it, overload it, or get around the limits that a league or broadcaster has set for your country.</p>
    </TextPage>
  );
}
