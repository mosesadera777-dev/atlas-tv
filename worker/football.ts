import { CLUBS } from "../src/content/clubs.ts";
import { BROADCASTERS, getLeague, type League } from "../src/content/leagues.ts";
import { COUNTRIES } from "../src/data/countries.ts";
import { feedUrl, parseFeed } from "../src/lib/feed.ts";
import { BIG, LOOK_BACK, clubOf, clubReader, isBig, isOn, readVideo, type Big, type Clip, type FootballData, type Game, type Guess, type MatchCard, type State } from "../src/lib/football.ts";
import { cached } from "./cache.ts";
import type { Env } from "./videos.ts";
import { youtube } from "./youtube-api.ts";

/*
 * Every match of the big leagues, with its score, and with the official videos of it: live where a broadcaster shows it
 * free, whole afterwards, and the highlights that leagues, clubs and broadcasters post.
 *
 * One object does this for all visitors and works by itself, also when nobody is looking. So nobody waits, and we stay
 * far below the free limits: ten calls a minute at football-data.org, 10,000 units a day at YouTube.
 */

const MINUTE = 60_000;
const HOUR = 3600_000;
const DAY = 24 * HOUR;

interface Found {
  id: string;
  title: string;
  by: string;
  guess: Guess;
  /** What YouTube said when it was asked. "no": gone, not for other sites, or not what it seemed to be. */
  kind?: "live" | "next" | "whole" | "highlights" | "no";
  starts?: string;
  only?: string[];
  not?: string[];
  /** When YouTube was last asked. */
  asked?: number;
  /** May not be shown before YouTube has said where it plays. */
  shy?: true;
}
export interface Memory {
  games: Game[];
  found: Record<string, Found[]>;
  /** When each part of the plan, and each channel, was last read. */
  got: Record<string, number>;
  /** Until when YouTube's API is left alone, after it refused. */
  rest?: number;
}
const EMPTY: Memory = { games: [], found: {}, got: {} };

/** Parts of the plan, in days from today. One call may ask for ten days. */
const PARTS: Record<string, [number, number]> = { now: [-1, 1], past: [-10, -2], soon: [2, 11], later: [12, 21], far: [22, 31] };
const CODES = BIG.map((slug) => getLeague(slug)!.data!).join();
const STATES: Record<string, State> = { SCHEDULED: "planned", TIMED: "planned", IN_PLAY: "live", PAUSED: "break", FINISHED: "over", AWARDED: "over" };
interface RawTeam {
  name: string | null;
  shortName?: string | null;
}
interface RawMatch {
  id: number;
  utcDate: string;
  status: string;
  competition: { code: string };
  homeTeam: RawTeam;
  awayTeam: RawTeam;
  score: { fullTime: { home: number | null; away: number | null } };
}
const team = (t: RawTeam) => ({ name: t.name ?? "", short: clubOf(t.name ?? "")?.short ?? (t.shortName || t.name || "") });
const byCode = new Map(BIG.map((slug) => [getLeague(slug)!.data!, slug]));

export function readGames(raw: RawMatch[]): Game[] {
  return raw.flatMap((m): Game[] => {
    const league = byCode.get(m.competition.code);
    if (!league || !m.homeTeam.name || !m.awayTeam.name) return [];
    const { home, away } = m.score.fullTime;
    const state = STATES[m.status] ?? "off";
    return [{ id: m.id, league, at: m.utcDate, timed: m.status !== "SCHEDULED" || !m.utcDate.endsWith("T00:00:00Z"), state, home: team(m.homeTeam), away: team(m.awayTeam), ...(state !== "planned" && home !== null && away !== null && { score: [home, away] as [number, number] }) }];
  });
}

/** Whose channels may have a video of our matches. */
interface Source {
  id: string;
  name: string;
  channel: string;
  club?: string;
  /** Known to show its videos in few countries only. */
  shy?: true;
  covers?: string[];
}
const CLUB_SOURCES: Source[] = Object.values(CLUBS).flat().flatMap((c) => (c.channel ? [{ id: c.channel, name: c.short, channel: c.channel, club: c.name }] : []));
const source = (l: League): Source => ({ id: l.channel, name: l.name, channel: l.channel, covers: l.covers ?? [l.slug], ...(l.limited && l.covers && { shy: true as const }) });
const OPEN_SOURCES: Source[] = [...BIG.map((slug) => source(getLeague(slug)!)), ...BROADCASTERS.filter((b) => b.covers?.some(isBig)).map(source)];
/** Those that broadcast whole matches. */
const LIVE_SOURCES: Source[] = BROADCASTERS.filter((b) => !b.quiet && b.covers?.some(isBig)).map(source);
const FEEDS_AT_ONCE = 24;
const KEPT_PER_MATCH = 12;

const ended = (g: Game) => Date.parse(g.at) + 105 * MINUTE;

/** Which channels to read now: those of matches that still lack a video first, each not more often than useful. */
export function dueSources(m: Memory, now: number): Source[] {
  const over = m.games.filter((g) => g.state === "over" && now - Date.parse(g.at) < LOOK_BACK);
  const fresh = (g: Game) => now - ended(g) < 30 * HOUR;
  const pause = (s: Source): number => {
    const mine = over.filter((g) => (s.club ? s.club === g.home.name || s.club === g.away.name : s.covers!.includes(g.league)));
    if (mine.length === 0) return Infinity;
    const lacking = mine.filter((g) => !(m.found[g.id] ?? []).some((f) => f.by === s.name && f.kind !== "no"));
    return lacking.some(fresh) ? 20 * MINUTE : lacking.length > 0 ? 5 * HOUR : 12 * HOUR;
  };
  return [...CLUB_SOURCES, ...OPEN_SOURCES]
    .map((s) => ({ s, late: now - (m.got[s.id] ?? 0) - pause(s) }))
    .filter((x) => x.late >= 0)
    .sort((a, b) => b.late - a.late)
    .slice(0, FEEDS_AT_ONCE)
    .map((x) => x.s);
}

interface ApiVideo {
  id: string;
  snippet?: { liveBroadcastContent?: string };
  status?: { embeddable?: boolean };
  contentDetails?: { duration?: string; regionRestriction?: { allowed?: string[]; blocked?: string[] } };
  liveStreamingDetails?: { scheduledStartTime?: string; actualStartTime?: string };
}
const minutes = (iso = "") => {
  const [, d, h, m] = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/.exec(iso) ?? [];
  return Number(d ?? 0) * 1440 + Number(h ?? 0) * 60 + Number(m ?? 0);
};

/** What a video really is, now that YouTube has told its length and its times. */
export function settle(f: Found, v: ApiVideo | undefined, game: Game, now: number): Found {
  const base = { id: f.id, title: f.title, by: f.by, guess: f.guess, asked: now };
  if (!v || v.status?.embeddable === false) return { ...base, kind: "no" };
  const { allowed, blocked } = v.contentDetails?.regionRestriction ?? {};
  const where = { ...(allowed && { only: allowed }), ...(blocked && { not: blocked }) };
  const kickOff = Date.parse(game.at);
  const near = (at?: string) => at !== undefined && Math.abs(Date.parse(at) - kickOff) < 4 * HOUR;
  const { scheduledStartTime: planned, actualStartTime: began } = v.liveStreamingDetails ?? {};
  switch (v.snippet?.liveBroadcastContent) {
    case "upcoming":
      return near(planned) && now < kickOff + 3 * HOUR ? { ...base, ...where, kind: "next", starts: planned } : { ...base, kind: "no" };
    case "live":
      // Some forget to end the broadcast.
      return near(began) && now < kickOff + 4 * HOUR ? { ...base, ...where, kind: "live" } : { ...base, kind: "no" };
  }
  const long = minutes(v.contentDetails?.duration);
  if (long >= 80 && f.guess !== "highlights" && (f.guess === "whole" || near(began))) return { ...base, ...where, kind: "whole" };
  // YouTube needs a while to turn a broadcast into a video. Until then it is asked again.
  if (f.guess === "cast" && near(began) && now < kickOff + 12 * HOUR) return { ...base, ...where, shy: true };
  return f.guess !== "cast" && long < 60 ? { ...base, ...where, kind: "highlights" } : { ...base, kind: "no" };
}

/** How long YouTube's word on a video is good for. */
const stale = (f: Found, game: Game, now: number) => {
  const age = now - (f.asked ?? 0);
  if (f.kind === "no") return false;
  if (f.kind === "live" || f.kind === "next") return age > (Math.abs(now - Date.parse(game.at)) < 3 * HOUR ? 4 * MINUTE : 2 * HOUR);
  return age > (f.kind ? DAY : 30 * MINUTE);
};

/** Open in more countries than this is as good as everywhere. */
const EVERYWHERE = 150;
const plays = (f: Found, country: string) => !country || ((!f.only || f.only.includes(country)) && !f.not?.includes(country));
const clip = (f: Found | undefined): Clip | undefined => f && { id: f.id, title: f.title, by: f.by, ...(f.starts && { starts: f.starts }) };
/** Made for the visitor's country comes first, then the league's own, then the clubs', then the others'. Short before extended. */
const place = (f: Found, g: Game, country: string) =>
  (f.only?.includes(country) ? 0 : f.by === getLeague(g.league)!.name ? 10 : f.by === g.home.short || f.by === g.away.short ? 20 : 30) + (/extended/i.test(f.title) ? 1 : 0) + (f.kind ? 0 : 2);

export function cardOf(g: Game, found: Found[], country: string, now: number): MatchCard {
  const open = found.filter((f) => f.kind !== "no" && (f.kind || !f.shy) && plays(f, country)).sort((a, b) => place(a, g, country) - place(b, g, country));
  const pick = (kind: Found["kind"]) => clip(open.find((f) => (f.kind ?? (f.guess === "cast" ? "no" : f.guess)) === kind));
  const ahead = g.state !== "over" && now < Date.parse(g.at) + 4 * HOUR;
  const casts = ahead ? found.filter((f) => f.kind === "live" || f.kind === "next") : [];
  // Some open one broadcast for each region.
  const free = new Map<string, Set<string>>();
  for (const f of casts) free.set(f.by, new Set([...(free.get(f.by) ?? []), ...COUNTRIES.map((c) => c.code).filter((c) => plays(f, c))]));
  const card: MatchCard = { id: g.id, league: g.league, at: g.at, timed: g.timed, state: g.state, home: g.home.short, away: g.away.short };
  if (g.score) card.score = g.score;
  if (ahead) Object.assign(card, { live: pick("live"), next: pick("next") });
  if (g.state === "over") Object.assign(card, { whole: pick("whole"), highlights: pick("highlights") });
  if (free.size > 0) card.free = [...free].map(([by, where]) => ({ by, countries: where.size > EVERYWHERE ? [] : [...where].sort() }));
  return card;
}

/** Everything of the last ten days and the next two weeks, and of each league at least the next few matches. */
export function forVisitor(m: Memory, country: string, now: number): FootballData {
  const ahead: Partial<Record<Big, number>> = {};
  const matches = [...m.games]
    .sort((a, b) => a.at.localeCompare(b.at) || a.id - b.id)
    .filter((g) => {
      if (Date.parse(g.at) < now - LOOK_BACK) return false;
      if (Date.parse(g.at) < now) return true;
      ahead[g.league] = (ahead[g.league] ?? 0) + 1;
      return Date.parse(g.at) < now + 14 * DAY || ahead[g.league]! <= 10;
    })
    .map((g) => cardOf(g, m.found[g.id] ?? [], country, now));
  return { at: new Date(m.got.now ?? 0).toISOString(), matches };
}

export class FootballMemory {
  private ctx: DurableObjectState;
  private env: Env;
  constructor(ctx: DurableObjectState, env: Env) {
    this.ctx = ctx;
    this.env = env;
  }
  private async load(): Promise<Memory> {
    return (await this.ctx.storage.get<Memory>("football")) ?? structuredClone(EMPTY);
  }
  async fetch(request: Request): Promise<Response> {
    const country = new URL(request.url).searchParams.get("country") ?? "";
    let m = await this.load();
    if (!m.got.now) {
      // The very first visitor.
      await this.plan(m, "now", Date.now());
      await this.ctx.storage.put("football", m);
    } else m = structuredClone(m);
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + 1000);
    return Response.json(forVisitor(m, country, Date.now()));
  }
  async alarm(): Promise<void> {
    const now = Date.now();
    const m = await this.load();
    try {
      await this.games(m, now);
      await this.watch(m, now);
      await this.ask(m, now);
    } finally {
      await this.ctx.storage.put("football", m);
      const on = m.games.some((g) => isOn(g, now));
      const started = !m.got.far || dueSources(m, now).length > 0;
      await this.ctx.storage.setAlarm(Date.now() + (on || started ? MINUTE : 5 * MINUTE));
    }
  }

  /** Results and plan. While a match is on, once a minute. */
  private async games(m: Memory, now: number): Promise<void> {
    const on = m.games.some((g) => isOn(g, now));
    const every: Record<string, number> = { now: on ? 50_000 : 10 * MINUTE, past: 6 * HOUR, soon: 3 * HOUR, later: 12 * HOUR, far: 12 * HOUR };
    const due = Object.keys(PARTS).filter((p) => now - (m.got[p] ?? 0) >= every[p]);
    // Two of the ten calls a minute at most. The tables and the predictor need the others.
    for (const part of due.slice(0, 2)) await this.plan(m, part, now);
    const shown = new Set(m.games.map((g) => String(g.id)));
    for (const id of Object.keys(m.found)) if (!shown.has(id)) delete m.found[id];
  }
  private async plan(m: Memory, part: string, now: number): Promise<void> {
    const day = (offset: number) => new Date(now + offset * DAY).toISOString().slice(0, 10);
    const [from, to] = PARTS[part].map(day);
    try {
      const res = await fetch(`https://api.football-data.org/v4/matches?competitions=${CODES}&dateFrom=${from}&dateTo=${day(PARTS[part][1] + 1)}`, { headers: { "X-Auth-Token": this.env.FOOTBALL_DATA_KEY! }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`football-data.org answers ${res.status}`);
      const games = readGames((await res.json<{ matches?: RawMatch[] }>()).matches ?? []);
      const ids = new Set(games.map((g) => g.id));
      // A match that is no longer in these days has been moved.
      m.games = [...m.games.filter((g) => !ids.has(g.id) && !(g.at.slice(0, 10) >= from && g.at.slice(0, 10) <= to) && now - Date.parse(g.at) < LOOK_BACK + 2 * DAY), ...games];
      m.got[part] = now;
    } catch (error) {
      console.warn(`Matches, ${part}: ${String(error)}`);
    }
  }

  /** Looks at the channels' newest videos and broadcasts. YouTube's feeds are free. */
  private async watch(m: Memory, now: number): Promise<void> {
    const soon = m.games.filter((g) => g.state !== "over" && g.state !== "off" && Date.parse(g.at) - now < 3 * DAY && now - Date.parse(g.at) < 4 * HOUR);
    const close = soon.some((g) => Date.parse(g.at) - now < 2 * HOUR);
    const jobs: { s: Source; list: "videos" | "live" }[] = dueSources(m, now).map((s) => ({ s, list: "videos" }));
    if (now - (m.got.live ?? 0) >= (close ? 5 : soon.length ? 20 : 60) * MINUTE) {
      jobs.push(...LIVE_SOURCES.map((s) => ({ s, list: "live" as const })));
      m.got.live = now;
    }
    if (jobs.length === 0) return;
    const clubsIn = clubReader(m.games.flatMap((g) => [g.home, g.away]));
    await Promise.all(
      jobs.map(async ({ s, list }) => {
        const xml = await fetch(feedUrl(s.channel, list), { signal: AbortSignal.timeout(10_000) }).then(
          (r) => (r.ok ? r.text() : null),
          () => null
        );
        if (list === "videos") m.got[s.id] = xml === null ? now - 10 * MINUTE : now;
        for (const v of xml === null ? [] : parseFeed(xml, "", list)) {
          const hit = readVideo({ title: v.title, at: v.at, list, club: s.club }, m.games, clubsIn);
          if (!hit) continue;
          const have = (m.found[hit.game.id] ??= []);
          if (have.length < KEPT_PER_MATCH && !have.some((f) => f.id === v.id)) have.push({ id: v.id, title: v.title, by: s.name, guess: hit.guess, ...(s.shy && { shy: true as const }) });
        }
      })
    );
  }

  /** Asks YouTube where the videos play and whether they are live. 50 videos cost 1 of 10,000 units a day. */
  private async ask(m: Memory, now: number): Promise<void> {
    if (!this.env.YOUTUBE_API_KEY || now < (m.rest ?? 0)) return;
    const games = new Map(m.games.map((g) => [String(g.id), g]));
    const due = Object.entries(m.found).flatMap(([id, list]) => list.filter((f) => !f.asked || stale(f, games.get(id)!, now)));
    const ids = [...new Set(due.sort((a, b) => (a.asked ?? 0) - (b.asked ?? 0)).map((f) => f.id))].slice(0, 150);
    if (ids.length === 0) return;
    const fields = "items(id,snippet/liveBroadcastContent,status/embeddable,contentDetails(duration,regionRestriction),liveStreamingDetails(scheduledStartTime,actualStartTime))";
    try {
      const api = youtube(this.env.YOUTUBE_API_KEY);
      const parts = Array.from({ length: Math.ceil(ids.length / 50) }, (_, i) => ids.slice(i * 50, i * 50 + 50));
      const videos = new Map((await Promise.all(parts.map((p) => api<ApiVideo>("videos", { part: "snippet,status,contentDetails,liveStreamingDetails", fields, id: p.join() })))).flat().map((v) => [v.id, v]));
      for (const [id, list] of Object.entries(m.found)) m.found[id] = list.map((f) => (ids.includes(f.id) ? settle(f, videos.get(f.id), games.get(id)!, now) : f));
      delete m.rest;
    } catch (error) {
      m.rest = now + 20 * MINUTE;
      console.warn(`Videos of matches: ${String(error)}`);
    }
  }
}

const unavailable = () => Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });

/** The matches of the big leagues, with the videos that play in the visitor's country. */
export async function football(env: Env, ctx: ExecutionContext, country: string): Promise<Response> {
  if (!env.FOOTBALL || !env.FOOTBALL_DATA_KEY) return unavailable();
  const memory = env.FOOTBALL;
  const at = /^[A-Z]{2}$/.test(country) ? country : "";
  const data = await cached<FootballData>(`football-1/${at}`, 20, ctx, async () => {
    try {
      const res = await memory.get(memory.idFromName("football")).fetch(`https://memory.internal/?country=${at}`);
      const found = res.ok ? await res.json<FootballData>() : null;
      return found?.matches.length ? found : null;
    } catch {
      return null;
    }
  });
  // The answer depends on the country, so only the visitor's own browser may keep it.
  return data ? Response.json(data, { headers: { "Cache-Control": "private, max-age=20" } }) : unavailable();
}
