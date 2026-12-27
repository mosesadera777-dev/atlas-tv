"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { FREE_RIGHTS, FREE_RIGHTS_AT, type FreeRight } from "@/content/free-rights";
import { getCountry, inSentence } from "@/lib/countries";
import { BIG, BIG_NAMES, type Big } from "@/lib/football";
import { formatDate, inWords } from "@/lib/format";
import { useStations } from "@/lib/use-stations";
import CountryPlate from "./CountryPlate";

const places = (codes: string[]) => inWords(codes.map((c) => getCountry(c)!).map(inSentence));

function Row({ right, mine }: { right: FreeRight; mine: boolean }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-line py-3">
      <div className="min-w-0 flex-1 basis-60">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium leading-snug">
          {right.countries.length === 1 && <CountryPlate code={right.countries[0]} />}
          {right.channel}
          {mine && <span className="rounded-sm bg-needle px-1.5 py-0.5 text-xs font-semibold text-on-needle">Your country</span>}
        </p>
        <p className="mt-1 text-sm text-muted">
          {right.what}, in {places(right.countries)}.{" "}
          <a href={right.source} target="_blank" rel="noopener noreferrer" className="link">
            Source
          </a>
        </p>
      </div>
      {right.here ? (
        <Link href={`/league/${right.here}`} prefetch={false} className="key" aria-label={`Videos of ${right.channel} here`}>
          Videos here
        </Link>
      ) : (
        <a href={right.link} target="_blank" rel="noopener noreferrer" className="key" aria-label={`${right.channel}, website`}>
          Website
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      )}
    </li>
  );
}

/** Which broadcasters show whole matches of the big leagues live and free, those of the visitor's country first. */
export default function FreeRights({ only }: { only?: Big }) {
  const country = useStations()?.country;
  const leagues = BIG.filter((l) => (!only || l === only) && FREE_RIGHTS.some((r) => r.league === l));
  if (leagues.length === 0) return null;
  const isMine = (r: FreeRight) => country !== undefined && r.countries.includes(country);
  return (
    <section aria-labelledby="free-live" className="mt-20">
      <h2 id="free-live" className="display scroll-mt-24 text-3xl sm:text-4xl">
        Whole matches, live and free
      </h2>
      <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
        The big leagues sell their live matches country by country. These broadcasters show some of them without a subscription, each only in its own country.
      </p>
      <div className={only ? "max-w-2xl" : "gap-x-12 md:columns-2"}>
        {leagues.map((l) => (
          <div key={l} className="mb-8 break-inside-avoid-column">
            {!only && <h3 className="pb-2 font-semibold">{BIG_NAMES[l]}</h3>}
            <ul className="border-t border-line-strong">
              {FREE_RIGHTS.filter((r) => r.league === l)
                .sort((a, b) => Number(isMine(b)) - Number(isMine(a)))
                .map((r) => (
                  <Row key={r.channel} right={r} mine={isMine(r)} />
                ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted">Last checked on {formatDate(FREE_RIGHTS_AT)}. Rights change, so look at the broadcaster’s own plan too.</p>
    </section>
  );
}
