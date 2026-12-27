"use client";

import Link from "next/link";
import { useState } from "react";
import { Headphones, Play } from "lucide-react";
import LeagueTable from "@/components/LeagueTable";
import { getLeague } from "@/content/leagues";
import { MATCH_RADIO } from "@/content/match-radio";
import { getCountry, inSentence } from "@/lib/countries";
import type { Fixture } from "@/lib/fixtures";
import { BIG, BIG_NAMES, clubOf, isOn, type Big, type Clip, type MatchCard } from "@/lib/football";
import { inWords } from "@/lib/format";
import { useFootball } from "@/lib/use-football";
import { MINUTE, useNow } from "@/lib/use-now";
import { play, usePlayer } from "@/store/player";

const DAY = 24 * 60 * MINUTE;
const time = (at: string) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function dayName(at: string, now: number): string {
  const date = new Date(at).toDateString();
  for (const [name, offset] of [["Today", 0], ["Yesterday", -DAY], ["Tomorrow", DAY]] as const) if (date === new Date(now + offset).toDateString()) return name;
  return new Date(at).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

/** By day, the biggest leagues first, then by the clock. */
const inOrder = (matches: MatchCard[], newest = false) =>
  matches
    .map((m) => ({ m, day: new Date(m.at).setHours(0, 0, 0, 0) }))
    .sort((a, b) => (newest ? b.day - a.day : a.day - b.day) || BIG.indexOf(a.m.league) - BIG.indexOf(b.m.league) || a.m.at.localeCompare(b.m.at) * (newest ? -1 : 1))
    .map(({ m }) => m);

const watch = (m: MatchCard, clip: Clip) => play({ kind: "video", id: clip.id, name: `${m.home} v ${m.away}`, league: m.league, from: clip.by });

/** What there is to watch of a match in the visitor's country, the best first. */
function useClips(m: MatchCard): { clip: Clip; label: string }[] {
  const refused = usePlayer((s) => s.refused);
  const all: { clip?: Clip; label: string }[] = [
    { clip: m.live, label: "Watch live" },
    { clip: m.highlights, label: "Highlights" },
    { clip: m.whole, label: "Whole match" },
  ];
  return all.filter((c): c is { clip: Clip; label: string } => c.clip !== undefined && !refused.includes(c.clip.id));
}

/** "free on LiveModeTV in Portugal": for matches that are not open where the visitor is. */
function Elsewhere({ match }: { match: MatchCard }) {
  if (!match.free?.length || match.live || match.next) return null;
  return (
    <p className="text-sm text-muted">
      Live and free{" "}
      {inWords(
        match.free.map(({ by, countries }) => {
          const names = countries.flatMap((c) => getCountry(c) ?? []).map(inSentence);
          return `on ${by}${names.length === 0 ? "" : ` in ${names.length > 3 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more countries` : inWords(names)}`}`;
        })
      )}
    </p>
  );
}

/** The source says that it is being played. A match whose start has merely passed may be late. */
const surely = (m: MatchCard) => m.state === "live" || m.state === "break" || m.live !== undefined;

const Lamp = () => <span className="lamp lamp-on" aria-hidden="true" />;

/** A match with a video: its picture, the score, and what to play. */
function VideoMatch({ match, now, named }: { match: MatchCard; now: number; named: boolean }) {
  const clips = useClips(match);
  const active = usePlayer((s) => clips.some((c) => c.clip.id === s.current?.id));
  const [first, ...others] = clips;
  if (!first) return null;
  const on = isOn(match, now);
  return (
    <li className={`panel grid min-w-0 grid-cols-[9.5rem_minmax(0,1fr)] overflow-hidden min-[30rem]:flex min-[30rem]:flex-col ${active ? "border-needle" : "hover:border-line-strong"}`}>
      <button type="button" onClick={() => watch(match, first.clip)} className="group relative block min-h-24 w-full overflow-hidden bg-sunken text-left min-[30rem]:aspect-video" aria-label={`${first.label}: ${match.home} v ${match.away}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`https://i.ytimg.com/vi/${first.clip.id}/mqdefault.jpg`} alt="" width={320} height={180} loading="lazy" className="absolute inset-0 size-full object-cover" />
        <span className="absolute bottom-2 left-2 flex h-9 items-center gap-1.5 rounded-full bg-needle pl-3 pr-3.5 text-sm font-semibold text-on-needle">
          <Play className="size-4" fill="currentColor" aria-hidden="true" />
          {first.label}
        </span>
        {on && (
          <span className="absolute right-2 top-2 flex items-center gap-1.5 rounded-sm bg-[#0d1014] px-2 py-1 text-xs font-semibold text-[#6fe0a4]">
            <Lamp />
            {match.state === "break" ? "Half time" : "Live"}
          </span>
        )}
      </button>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <h4 className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 font-semibold leading-snug">
          <span className="truncate">{match.home}</span>
          <span className="readout">{match.score?.[0]}</span>
          <span className="truncate">{match.away}</span>
          <span className="readout">{match.score?.[1]}</span>
        </h4>
        <p className="mt-auto text-sm text-muted">
          {named && `${BIG_NAMES[match.league]}, `}
          <time dateTime={match.at}>{dayName(match.at, now)}</time>. From {first.clip.by}
        </p>
        {others.map((o) => (
          <button key={o.clip.id} type="button" className="key self-start" onClick={() => watch(match, o.clip)} aria-label={`${o.label}: ${match.home} v ${match.away}`}>
            <Play className="size-4" fill="currentColor" aria-hidden="true" />
            {o.label}
          </button>
        ))}
      </div>
    </li>
  );
}

/** One line for a match: when, who, and the score. */
function Line({ match, now, named }: { match: MatchCard; now: number; named: boolean }) {
  const on = isOn(match, now);
  return (
    <li className="grid grid-cols-[3.6rem_minmax(0,1fr)] gap-x-3 border-b border-line py-2.5">
      <span className="readout pt-0.5 text-sm text-muted">
        {match.state === "off" ? "Off" : on && surely(match) ? <span className="flex items-center gap-1.5 text-ink"><Lamp />{match.state === "break" ? "HT" : "Live"}</span> : match.state === "over" ? "FT" : match.timed ? <time dateTime={match.at}>{time(match.at)}</time> : "--:--"}
      </span>
      <div className="min-w-0">
        <p className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 font-medium leading-snug">
          <span className="truncate">{match.home}</span>
          <span className="readout">{match.score?.[0]}</span>
          <span className="truncate">{match.away}</span>
          <span className="readout">{match.score?.[1]}</span>
        </p>
        {named && <p className="text-sm text-muted">{BIG_NAMES[match.league]}</p>}
        {match.next && <p className="text-sm font-semibold">Live here at {time(match.next.starts ?? match.at)}, from {match.next.by}</p>}
        <Elsewhere match={match} />
      </div>
    </li>
  );
}

function Days({ matches, now, named }: { matches: MatchCard[]; now: number; named: boolean }) {
  return [...Map.groupBy(matches, (m) => dayName(m.at, now))].map(([day, list]) => (
    <section key={day} aria-label={day} className="mb-6">
      <h4 className="border-b border-line-strong pb-1.5 text-sm font-semibold">{day}</h4>
      <ul>
        {list.map((m) => (
          <Line key={m.id} match={m} now={now} named={named} />
        ))}
      </ul>
    </section>
  ));
}

const nameOf = (club: string) => clubOf(club)?.short ?? club.replace(/ A?FC$/, "");

/** The season plan that the page was built with, until the server answers or when it does not. */
const planned = (plan: Partial<Record<Big, Fixture[]>>): MatchCard[] =>
  BIG.flatMap((league) =>
    (plan[league] ?? []).map((f, i): MatchCard => ({ id: -1000 * (BIG.indexOf(league) + 1) - i, league, at: f.at ?? `${f.day}T12:00:00Z`, timed: f.at !== undefined, state: "planned", home: nameOf(f.home), away: nameOf(f.away) }))
  ).sort((a, b) => a.at.localeCompare(b.at));

/**
 * The matches of the big leagues: what is on, the results with their official videos, and what comes next.
 * With `only` it shows one league, and nothing to choose.
 */
export default function BigLeagues({ plan, only, short = false }: { plan: Partial<Record<Big, Fixture[]>>; only?: Big; short?: boolean }) {
  const data = useFootball();
  const now = useNow(true, MINUTE);
  const [chosen, setChosen] = useState<Big | null>(null);
  const [shown, setShown] = useState(short ? 6 : 9);
  const [more, setMore] = useState(false);
  const refused = usePlayer((s) => s.refused);
  const league = only ?? chosen;
  if (now === 0) return <p className="panel min-h-60 p-6 text-muted">Looking for today’s matches…</p>;

  const all = (data?.matches ?? planned(plan)).filter((m) => !league || m.league === league);
  const playable = (m: MatchCard) => [m.live, m.highlights, m.whole].some((c) => c && !refused.includes(c.id));
  const on = all.filter((m) => isOn(m, now));
  const over = inOrder(all.filter((m) => m.state === "over"), true);
  const videos = [...on.filter((m) => m.live && playable(m)), ...over.filter(playable)];
  const lines = over.filter((m) => !playable(m));
  const next = inOrder(all.filter((m) => (m.state === "planned" || m.state === "off") && !isOn(m, now) && Date.parse(m.at) > now - 3 * 60 * MINUTE));
  const nextShown = next.slice(0, more ? 60 : short ? 6 : 10);
  const running = on.filter((m) => !m.live);
  const named = !league;
  const pick = (l: Big | null) => {
    setChosen(l);
    setShown(short ? 6 : 9);
    setMore(false);
  };
  return (
    <div>
      {!only && (
        <div role="group" aria-label="League" className="mb-6 flex flex-wrap gap-2">
          {[null, ...BIG].map((l) => (
            <button key={l ?? "all"} type="button" aria-pressed={chosen === l} onClick={() => pick(l)} className={`key ${chosen === l ? "key-on" : ""}`}>
              {l ? BIG_NAMES[l] : "All"}
            </button>
          ))}
        </div>
      )}
      {running.length > 0 && (
        <section aria-label="Matches being played" className="mb-8">
          <h3 className="display mb-3 text-2xl">{running.some(surely) ? "On now" : "Should be on now"}</h3>
          <ul className="border-t border-line-strong sm:columns-2 sm:gap-10 [&>li]:break-inside-avoid">
            {running.map((m) => (
              <Line key={m.id} match={m} now={now} named={named} />
            ))}
          </ul>
          {running.some((m) => MATCH_RADIO.some((r) => r.leagues.includes(m.league))) && (
            <Link href={only ? "#listen" : "/football#listen"} className="key mt-4">
              <Headphones className="size-4" aria-hidden="true" />
              Hear it on the radio
            </Link>
          )}
        </section>
      )}
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <section aria-label="Match videos" className="min-w-0">
          <h3 className="display mb-4 text-2xl">{on.some((m) => m.live) ? "Live and latest matches" : "Latest matches"}</h3>
          {videos.length > 0 ? (
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 min-[30rem]:grid-cols-2 min-[30rem]:gap-4 xl:grid-cols-3">
              {videos.slice(0, shown).map((m) => (
                <VideoMatch key={m.id} match={m} now={now} named={named} />
              ))}
            </ul>
          ) : (
            <p className="panel p-6 text-muted">
              {data === undefined ? "Looking for the newest matches…" : data === null ? "We cannot reach the results at the moment. The plan of the season is still here." : over.length === 0 ? "No match was played in the last ten days. The next ones are in the list." : "No match of the last ten days has a video that plays in your country yet."}
            </p>
          )}
          {videos.length > shown && (
            <button type="button" className="key mt-5 min-h-11 max-sm:w-full" onClick={() => setShown((n) => n + 9)}>
              Show more matches
            </button>
          )}
          {!short && lines.length > 0 && (
            <div className="mt-10">
              <h3 className="display mb-4 text-2xl">{videos.length > 0 ? "Other results" : "Results"}</h3>
              <Days matches={lines.slice(0, 30)} now={now} named={named} />
            </div>
          )}
        </section>
        <aside className="min-w-0" aria-label="Next matches and table">
          <h3 className="display mb-4 text-2xl">Next matches</h3>
          {next.length > 0 ? <Days matches={nextShown} now={now} named={named} /> : <p className="text-muted">Nothing is planned for the coming weeks.</p>}
          {next.length > nextShown.length && !more && (
            <button type="button" className="key" onClick={() => setMore(true)}>
              Show more
            </button>
          )}
          {league && !short && (
            <div className="mt-10">
              <LeagueTable key={league} slug={league} results={false} />
            </div>
          )}
        </aside>
      </div>
      <p className="mt-6 text-sm text-muted">
        Times are yours, and scores can be a few minutes late. Videos come from the leagues, clubs and broadcasters themselves; we leave out those that we know are closed in your country. Football data provided by the Football-Data.org API.{" "}
        {short && (
          <Link href="/football" className="link">
            See all football
          </Link>
        )}
        {chosen && !short && (
          <Link href={`/league/${chosen}`} className="link">
            Everything about {getLeague(chosen)!.name}
          </Link>
        )}
      </p>
    </div>
  );
}

