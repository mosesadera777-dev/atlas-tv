import SurpriseButton from "@/components/SurpriseButton";
import { COMPETITIONS } from "@/content/leagues";
import { printDial } from "@/lib/dial-layout";
import { TV_COUNTRIES, channelsOf, openOf } from "@/lib/tv";
import Receiver from "./Receiver";

const BRIGHT = 30; // this many countries with the most channels are printed brighter

export default function Hero() {
  const channels = Object.fromEntries(TV_COUNTRIES.map((c) => [c.code, openOf(c.code).length || channelsOf(c.code).length]));
  const busy = Object.keys(channels)
    .sort((a, b) => channels[b] - channels[a])
    .slice(0, BRIGHT);
  return (
    <Receiver face={printDial()} channels={channels} busy={busy}>
      <h1 className="display text-[2.35rem] sm:text-5xl lg:text-[min(3.6vw,6vh,3.4rem)]">Movies, live TV and football, on one dial</h1>
      <p className="mt-4 max-w-[44ch] text-pretty leading-relaxed text-muted sm:text-lg">
        Whole films and series, football from {COMPETITIONS.length} leagues and federations, and live television from {TV_COUNTRIES.length} countries. Nothing to pay, nothing to sign up for.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <a href="#top" className="key key-main min-h-12 px-5 text-base">
          Box office
        </a>
        <a href="#series" className="key min-h-12 px-4 text-base">
          Series
        </a>
        <a href="#demand" className="key min-h-12 px-4 text-base">
          New
        </a>
        <a href="#football" className="key min-h-12 px-4 text-base">
          Football
        </a>
        <a href="#tv" className="key min-h-12 px-4 text-base">
          Live TV
        </a>
        <SurpriseButton />
      </div>
    </Receiver>
  );
}
