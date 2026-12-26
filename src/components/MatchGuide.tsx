"use client";

import Link from "next/link";
import { ExternalLink, Play } from "lucide-react";
import { FREE_MATCHES, FREE_MATCHES_AT, type FreeMatch } from "@/content/free-matches";
import { STATIONS } from "@/content/stations";
import { getCountry, inSentence } from "@/lib/countries";
import { formatDate } from "@/lib/format";
import { MINUTE, useNow } from "@/lib/use-now";
import { useStations, type Reception } from "@/lib/use-stations";
import { playStation } from "@/store/player";
import CountryPlate from "./CountryPlate";

/** Extra time and penalties included. */
const LASTS = 3 * 3600_000;

function Row({ match, now, reception }: { match: FreeMatch; now: number; reception: Reception | null }) {
  const start = Date.parse(match.at);
  const on = now >= start;
  const mine = match.free.some((f) => f.country === reception?.country);
  return (
    <li className="grid gap-x-6 gap-y-3 border-b border-line py-4 sm:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1fr)]">
      <time dateTime={match.at} className="text-sm text-muted">
        <span className="block font-semibold text-ink">
          {now ? new Date(start).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : formatDate(match.at.slice(0, 10))}
        </span>
        {now === 0 ? "--:--" : on ? "On now" : new Date(start).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
      </time>
      <div className="min-w-0">
        <h3 className="font-semibold leading-snug">
          {match.home} <span className="font-normal text-muted">v</span> {match.away}
        </h3>
        <p className="text-sm text-muted">
          {match.competition}
          {mine && <span className="font-semibold text-ink"> · Free in your country</span>}
        </p>
      </div>
      <ul className="space-y-2 text-sm">
        {match.free.map((f) => {
          const station = STATIONS.find((s) => s.id === f.station && reception?.open.includes(s.id));
          const country = getCountry(f.country)!;
          return (
            <li key={f.channel} className="flex flex-wrap items-center gap-2">
              <CountryPlate code={f.country} />
              <span className="min-w-0 flex-1">
                {f.channel} <span className="text-muted">in {inSentence(country)}</span>
              </span>
              {station ? (
                <button type="button" className="key" onClick={() => playStation(station)} aria-label={`Watch ${station.name}`}>
                  <Play className="size-4" fill="currentColor" aria-hidden="true" />
                  Watch
                </button>
              ) : (
                <a href={f.link} target="_blank" rel="noopener noreferrer" className="key" aria-label={`${f.channel}, website`}>
                  Website
                  <ExternalLink className="size-4" aria-hidden="true" />
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </li>
  );
}

/** Big matches with an announced free broadcast, those in the visitor's country marked. */
export default function MatchGuide({ short = false }: { short?: boolean }) {
  const now = useNow(true, MINUTE);
  const reception = useStations();
  const next = FREE_MATCHES.filter((m) => Date.parse(m.at) + LASTS > now);
  if (next.length === 0) return null;
  return (
    <section aria-labelledby="guide" className="mt-16">
      <h2 id="guide" className="display scroll-mt-24 text-3xl sm:text-4xl">
        Big matches, free on TV
      </h2>
      <p className="mb-4 mt-3 max-w-[62ch] leading-relaxed text-muted">
        Where a broadcaster has announced that it shows the match free. It is free in the country named, and usually blocked elsewhere.
      </p>
      <ul className="border-t border-line-strong">
        {(short ? next.slice(0, 4) : next).map((m) => (
          <Row key={m.at + m.home} match={m} now={now} reception={reception} />
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted">
        Times are yours. Last checked on {formatDate(FREE_MATCHES_AT)}; broadcasters can still change their plans.{" "}
        {short && next.length > 4 && (
          <Link href="/live#guide" className="link">
            See all {next.length} matches
          </Link>
        )}
      </p>
    </section>
  );
}
