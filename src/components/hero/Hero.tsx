import SurpriseButton from "@/components/SurpriseButton";
import { BROADCASTERS, COMPETITIONS } from "@/content/leagues";
import { printDial } from "@/lib/dial-layout";
import { TV_COUNTRIES, channelsOf } from "@/lib/tv";
import Receiver from "./Receiver";

const BRIGHT = 30; // this many countries with the most channels are printed brighter

export default function Hero() {
  const channels = Object.fromEntries(TV_COUNTRIES.map((c) => [c.code, channelsOf(c.code).length]));
  const busy = Object.keys(channels)
    .sort((a, b) => channels[b] - channels[a])
    .slice(0, BRIGHT);
  return (
    <Receiver face={printDial()} channels={channels} busy={busy}>
      <h1 className="display text-[2.35rem] sm:text-5xl lg:text-[min(4.1vw,3.9rem)]">Free football and live TV, on one dial</h1>
      <p className="mt-4 max-w-[44ch] text-pretty leading-relaxed text-muted sm:text-lg">
        Matches and highlights from {COMPETITIONS.length} leagues and federations and {BROADCASTERS.length} broadcasters, and live television from {TV_COUNTRIES.length} countries.
        There is nothing to pay and nothing to sign up for.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <a href="#live" className="key key-main min-h-12 px-6 text-base">
          Watch football
        </a>
        <a href="#tv" className="key min-h-12 px-5 text-base">
          Live TV
        </a>
        <SurpriseButton />
      </div>
    </Receiver>
  );
}
