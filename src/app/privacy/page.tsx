import type { Metadata } from "next";
import { DAILYMOTION_PLAYER } from "@/lib/dailymotion";
import TextPage from "@/components/site/TextPage";
import { CONTACT_EMAIL, PAGES_UPDATED, RADIO_URL } from "@/config/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Privacy",
  description: "What Atlas TV keeps in your browser, and which other services your browser contacts when you watch something.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <TextPage title="Privacy" path="/privacy" updated={PAGES_UPDATED} lead="There are no accounts here and no ads. Atlas TV is the television part of atlas-radio.com.">
      <h2>What stays in your browser</h2>
      <p>
        Your favorite channels, the last 24 you watched and your choice of light or dark, which counts for Atlas Radio too. We cannot see them. Clearing the data
        of atlas-radio.com in your browser erases them, together with what the radio remembers for you. That is listed in the{" "}
        <a href={`${RADIO_URL}/privacy`}>privacy policy of Atlas Radio</a>.
      </p>
      <h2>YouTube</h2>
      <p>
        The small pictures on football videos, films, series and trailers are loaded from YouTube, which therefore sees your IP address when you open a page that
        shows them. Nothing else is loaded from YouTube until you press play. Then YouTube’s own player opens, which
        may set cookies and, if you are signed in to YouTube, recognizes your account. By playing a video you use YouTube’s
        services, under the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a> and the{" "}
        <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.
      </p>
      <h2>TV channels</h2>
      {DAILYMOTION_PLAYER && <p>Some series play from Dailymotion, and their pictures come from there. Dailymotion then sees your IP address and may use cookies of its own.</p>}
      <p>The old classics play from the Internet Archive, and their pictures come from there. The Archive then sees your IP address.</p>
      <p>The box office list comes from Wikipedia and Wikidata through our own server, so they do not see you.</p>
      <p>The posters and photos on the first page, on “Discover” and “Streaming”, on the pages of single titles and in the air schedule come from Trakt, TMDB, TVmaze or Movie of the Night. Those from Trakt pass through our own server. The other three see your IP address when their pictures are on the page. What you search there goes through our own server, so they do not learn who asked.</p>
      <p>When you watch a channel, your browser connects straight to its broadcaster, which sees your IP address like any website does. Channels marked “YouTube” open YouTube’s player, as described above.</p>
      <h2>Our own server</h2>
      <p>
        The site runs on Cloudflare, which handles technical details of every request, such as your IP address, to deliver the pages and
        to prevent abuse. We use the country that Cloudflare derives from it to leave out videos that are blocked there, and do not store
        it. See the <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare privacy policy</a>.
      </p>
      <p>
        Cloudflare may also add a small script to a page that counts the visit and measures how fast the page loads. According to Cloudflare, it does{" "}
        <a href="https://developers.cloudflare.com/web-analytics/about/">not collect or use personal data</a>.
      </p>
      <h2>Telegram</h2>
      <p>
        Our Telegram bot answers a command and forgets it. It stores neither your messages nor your name. What Telegram itself keeps is up
        to its <a href="https://telegram.org/privacy">privacy policy</a>.
      </p>
      <h2>Questions</h2>
      <p>
        Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </TextPage>
  );
}
