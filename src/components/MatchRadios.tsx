"use client";

import { ExternalLink, Headphones } from "lucide-react";
import { MATCH_RADIO, type MatchRadio } from "@/content/match-radio";
import { BIG_NAMES, type Big } from "@/lib/football";
import { inWords } from "@/lib/format";
import { useStations } from "@/lib/use-stations";
import { playRadio, usePlayer } from "@/store/player";
import CountryPlate from "./CountryPlate";

function Row({ radio, only }: { radio: MatchRadio; only?: Big }) {
  const on = usePlayer((s) => s.current?.id === radio.id);
  return (
    <li className={`flex items-start justify-between gap-4 border-b py-3 ${on ? "border-needle" : "border-line"}`}>
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium leading-snug">
          <CountryPlate code={radio.country} />
          {radio.name}
          <span className="text-sm font-normal text-muted">in {radio.language}</span>
        </p>
        <p className="mt-1 text-sm text-muted">
          {!only && <>{inWords(radio.leagues.map((l) => BIG_NAMES[l]))}. </>}
          {radio.what}.{" "}
          <a href={(only && radio.proof?.[only]) ?? radio.source} target="_blank" rel="noopener noreferrer" className="link">
            Source
          </a>
        </p>
      </div>
      {radio.stream ? (
        <button type="button" className={`key shrink-0 ${on ? "key-on" : ""}`} aria-pressed={on} onClick={() => playRadio(radio)} aria-label={`Listen to ${radio.name}`}>
          <Headphones className="size-4" aria-hidden="true" />
          Listen
        </button>
      ) : (
        <a href={radio.site} target="_blank" rel="noopener noreferrer" className="key shrink-0" aria-label={`${radio.name}, website`}>
          Website
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      )}
    </li>
  );
}

/** Stations that commentate the big leagues, those of the visitor's country first. */
export default function MatchRadios({ only }: { only?: Big }) {
  const country = useStations()?.country;
  const list = MATCH_RADIO.filter((r) => !only || r.leagues.includes(only)).sort((a, b) => Number(b.country === country) - Number(a.country === country));
  if (list.length === 0) return null;
  return (
    <section aria-labelledby="listen" className="mt-20">
      <h2 id="listen" className="display scroll-mt-24 text-3xl sm:text-4xl">
        Hear the matches live
      </h2>
      <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
        Where the picture is sold, the radio is often free. These stations commentate the big leagues, straight from the broadcaster. Between matches you hear
        their usual programme.
      </p>
      <ul className={`border-t border-line-strong ${only ? "max-w-2xl" : "gap-x-12 md:columns-2 [&>li]:break-inside-avoid-column"}`}>
        {list.map((r) => (
          <Row key={r.id} radio={r} only={only} />
        ))}
      </ul>
    </section>
  );
}
