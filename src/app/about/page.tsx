import Credit from "@/components/titles/Credit";
import type { Metadata } from "next";
import Link from "next/link";
import TextPage from "@/components/site/TextPage";
import { CONTACT_EMAIL, PAGES_UPDATED, RADIO_URL } from "@/config/site";
import { COMPETITIONS } from "@/content/leagues";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description: "How Atlas TV finds free football and live television, what it leaves out, and who makes it.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <TextPage title="About Atlas TV" path="/about" updated={PAGES_UPDATED} lead="A guide to football and television that you are allowed to watch for free.">
      <h2>Where the football comes from</h2>
      <p>
        Many leagues give a lot away. Some broadcast matches live on YouTube, some post whole matches afterwards, and nearly all publish
        highlights. The trouble is finding them among thousands of copies and fakes. Atlas TV follows the official channels of{" "}
        {COMPETITIONS.length} leagues and federations. We looked up each channel by hand, because some of the obvious names belong to
        somebody else.
      </p>
      <p>
        For the big leagues we also follow the clubs themselves. Atlas TV reads the titles of their new videos, finds the match each one
        belongs to, and puts it next to the score. If a title is unclear, the match stays without a video.
      </p>
      <p>
        Some broadcasters also show matches that they bought the rights to on their own YouTube channels, usually only in the countries
        they serve. Atlas TV asks YouTube where each video may be shown and lists it only there. That is why somebody in Portugal or Brazil
        may see matches here that you do not.
      </p>
      <h2>Where the television comes from</h2>
      <p>
        Channels come from a public directory that volunteers look after. We take a channel only if its stream comes from the
        broadcaster itself: from its own web address, from its account at a delivery company, or because its own website plays it. We leave
        out most film channels, because few of them own what they show, and also streams that work only with a trick, and anything on the
        directory’s blocklist.
      </p>
      <p>
        Broadcasters without such a stream are shown from their official YouTube channel. If nothing is live there, you see their newest
        broadcasts or programs, one after the other, and the player says so. That way small countries have something to watch too.
      </p>
      <p>
        A real browser tries every channel once a day. One that shows no picture two days running moves to the end of its list until it is back.
      </p>
      <p>
        Some broadcasters open their stream only in their own country. Those channels say “home country only”. We work that out from a
        test in the United States, so now and then it is wrong. Many large channels are missing, because they are paid, or show nothing free online.
      </p>
      <p>
        The channels under “Football on free TV” we looked up by hand. They come from the broadcaster’s own server, and
        you see those that are open in your country.
      </p>
      <h2>Where the films come from</h2>
      <p>
        From the YouTube channels of the studios, producers and distributors that own or sell them. We looked up each channel by hand and
        left out those that only collect other people’s films. Only films that YouTube shows in every country are listed.
      </p>
      <p>
        The cinema rooms are a timetable. The clock decides which film runs and how far it is, so everybody sees the same scene. The film
        itself still comes from its owner’s channel. Trailers come from the studios’ own channels and are renewed every day.
      </p>
      <p>
        The Old Classics are silent films from before 1931. Their copyright has run out, and the <a href="https://archive.org">Internet Archive</a>{" "}
        keeps them. The year of a film comes from its title or from <a href="https://www.wikidata.org">Wikidata</a>. Where neither gives it
        for certain, we leave it out.
      </p>
      <h2>Where the box office list comes from</h2>
      <p>
        From <a href="https://www.wikidata.org">Wikidata</a>, which says what was released when, and from the number of times each film’s page
        on Wikipedia is opened. That shows what people are curious about, not how many tickets were sold. Where the site
        shows what films earned last weekend, the figures are from the United States and come from Trakt. The ten films that
        earned most this year are from <a href="https://en.wikipedia.org">Wikipedia</a>, and the most watched trailers are chosen and posted by{" "}
        <a href="https://kinocheck.com">KinoCheck</a>.
      </p>
      <h2>Where the series come from</h2>
      <p>
        From playlists that broadcasters and producers keep on their own YouTube channels. We list those with whole episodes. Some owners
        close a series in a few countries, and then it is not listed there. The guide to new episodes uses{" "}
        <a href="https://www.tvmaze.com">TVmaze</a>, whose data anyone may use under the CC BY-SA licence. Those episodes play on the channel
        or service named, not here.
      </p>
      <h2>Where the details of films and series come from</h2>
      <p>Titles, cast, ratings and episodes on “Discover” and “Streaming” come from the sources named here. They do not run this site.</p>
      <p className="mt-12 max-w-[68ch] text-sm text-muted">Atlas TV uses Trakt but is not endorsed or certified by Trakt.</p>
      <Credit streaming />
      <h2>Where the predictions come from</h2>
      <p>
        From past scores and nothing else. The predictor works them out in your browser, and we{" "}
        <Link href="/predictor/method">show how often it is right</Link>.
      </p>
      <h2>What you will not find</h2>
      <p>
        Matches that a broadcaster has paid for, shown without permission. If a league does not give a match away, its page here links to
        its official site instead, where you can see who shows it in your country.
      </p>
      <h2>Who makes it</h2>
      <p>
        Atlas TV is built by Moses Adera, who also makes <a href={RADIO_URL}>Atlas Radio</a>. Questions and corrections are
        welcome at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. To have a channel changed or removed, see{" "}
        <Link href="/copyright">copyright and removal</Link>.
      </p>
    </TextPage>
  );
}
