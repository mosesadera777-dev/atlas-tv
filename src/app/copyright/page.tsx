import type { Metadata } from "next";
import TextPage from "@/components/site/TextPage";
import { CONTACT_EMAIL, PAGES_UPDATED } from "@/config/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Copyright and removal",
  description: "How Atlas TV treats the pictures of leagues and broadcasters, and how to have a channel or video removed.",
  path: "/copyright",
});

export default function CopyrightPage() {
  return (
    <TextPage title="Copyright and removal" path="/copyright" updated={PAGES_UPDATED} lead="Pictures belong to the leagues and broadcasters who make them. If yours are here and you want that changed, tell us.">
      <h2>What we host</h2>
      <p>
        No video at all. Football plays in YouTube’s player from the league’s own channel, films, series and trailers from their owners’ channels, silent films from before 1931 in the player of the Internet Archive, and television comes straight from the
        broadcaster’s server to the viewer. If you remove a video or stop a stream, it is gone here too.
      </p>
      <h2>If you run a channel</h2>
      <p>
        You do not need a legal notice. Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>, if possible from an address at the
        channel’s own domain, and say whether you want the entry corrected or removed. An entry that we take out stays out.
      </p>
      <h2>Sending a copyright notice</h2>
      <p>
        Send it to <a href={`mailto:${CONTACT_EMAIL}?subject=Copyright%20notice`}>{CONTACT_EMAIL}</a> with “Copyright notice” in the subject
        line. Please include:
      </p>
      <ol>
        <li>your name, address, telephone number and email address;</li>
        <li>the work that is yours;</li>
        <li>the address of the page here, and what on it should go;</li>
        <li>a statement that you believe in good faith that the use is not authorized by the owner, its agent or the law;</li>
        <li>a statement, under penalty of perjury, that the notice is accurate and that you are the owner or may act for the owner;</li>
        <li>your physical or electronic signature.</li>
      </ol>
      <p>We review every complete notice and act on it promptly.</p>
    </TextPage>
  );
}
