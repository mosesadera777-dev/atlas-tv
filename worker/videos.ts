import { LEAGUES, broadcastersOf, getLeague, type League } from "../src/content/leagues.ts";
import { feedUrl, fileUnder, merge, parseFeed, type Video } from "../src/lib/feed.ts";
import { cached } from "./cache.ts";

export interface Env {
  ASSETS: Fetcher;
  /** Optional, free: YouTube Data API v3. Adds what is live now and what is blocked where. */
  YOUTUBE_API_KEY?: string;
  /** Optional, free: football-data.org. Adds results and league tables. */
  FOOTBALL_DATA_KEY?: string;
}

/** What the API knows about a video. Kept at the edge, never sent out as it is. */
interface Known extends Video {
  allowed?: string[];
  blocked?: string[];
}

const FEED_SECONDS = 600;
const LIVE_SECONDS = 300;
const IDS_PER_CALL = 50;
const SOON = 36 * 3600_000;

/** What is kept at the edge. `checked` says whether YouTube told us what is live and what is blocked where. */
interface Checked {
  checked: boolean;
  videos: Known[];
}

async function feed(league: League, list: "videos" | "live", limit: number): Promise<Video[]> {
  try {
    const res = await fetch(feedUrl(league.channel, list), {
      signal: AbortSignal.timeout(10_000),
      cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": FEED_SECONDS, "404": FEED_SECONDS, "500-599": 0 } },
    });
    if (res.ok) return fileUnder(parseFeed(await res.text(), league.slug, list, limit), league);
    if (res.status !== 404) console.warn(`${league.slug} ${list}: YouTube answers ${res.status}`);
    return [];
  } catch (error) {
    console.warn(`${league.slug} ${list}: ${String(error)}`);
    return [];
  }
}

interface ApiVideo {
  id: string;
  snippet?: { liveBroadcastContent?: string };
  status?: { embeddable?: boolean };
  liveStreamingDetails?: { scheduledStartTime?: string };
  contentDetails?: { regionRestriction?: { allowed?: string[]; blocked?: string[] } };
}

/** Asks YouTube about 50 videos at a time. Each call costs 1 of 10,000 free units a day. Null: no key, or YouTube refused. */
async function ask(list: Video[], key: string | undefined): Promise<Known[] | null> {
  if (!key) return null;
  try {
    const parts = Array.from({ length: Math.ceil(list.length / IDS_PER_CALL) }, (_, i) => list.slice(i * IDS_PER_CALL, (i + 1) * IDS_PER_CALL));
    const answers = await Promise.all(
      parts.map(async (part) => {
        const url = new URL("https://www.googleapis.com/youtube/v3/videos");
        url.search = new URLSearchParams({ part: "snippet,status,contentDetails,liveStreamingDetails", id: part.map((v) => v.id).join(), key }).toString();
        const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
        if (!res.ok) throw new Error(`YouTube's API answers ${res.status}`);
        return (await res.json<{ items: ApiVideo[] }>()).items;
      })
    );
    const found = new Map(answers.flat().map((v) => [v.id, v]));
    return list.flatMap((v): Known[] => {
      const about = found.get(v.id);
      if (!about || about.status?.embeddable === false) return [];
      const state = about.snippet?.liveBroadcastContent;
      const starts = state === "upcoming" ? about.liveStreamingDetails?.scheduledStartTime : undefined;
      if (state === "upcoming" && !(starts && v.match && Math.abs(Date.parse(starts) - Date.now()) < SOON)) return [];
      return [{ ...v, live: state === "live", ...(starts && { starts }), ...about.contentDetails?.regionRestriction }];
    });
  } catch (error) {
    console.warn(String(error));
    return null;
  }
}

/** Without YouTube's answer we cannot tell where a video is blocked, so channels that block nearly everybody are left out. */
async function check(found: Video[], env: Env, own?: string): Promise<Checked | null> {
  if (found.length === 0) return null;
  const known = await ask(found, env.YOUTUBE_API_KEY);
  if (known) return { checked: true, videos: known };
  return { checked: false, videos: found.filter((v) => (own && (v.by ?? v.league) === own) || !getLeague(v.by ?? v.league)?.limited) };
}

const rank = (v: Video) => (v.live ? 0 : v.starts ? 1 : 2);

/** Takes out what YouTube does not show in the visitor's country. Live comes first, then what starts next, then the newest. */
export function forCountry(list: Known[], country: string): Video[] {
  const seen = new Set<string>();
  return list
    .filter((v) => !country || ((!v.allowed || v.allowed.includes(country)) && !v.blocked?.includes(country)))
    .map(({ id, title, at, league, by, match, live, starts }) => ({ id, title, at, league, by, match, live, starts }))
    .sort((a, b) => rank(a) - rank(b) || (a.starts && b.starts ? a.starts.localeCompare(b.starts) : b.at.localeCompare(a.at)))
    .filter((v) => {
      // Some broadcasters open one stream per region, all with the same title.
      const name = `${v.by ?? v.league} ${v.title}`;
      return !seen.has(name) && seen.add(name);
    });
}

/** The answer depends on the country, so only the visitor's own browser may keep it. */
const answer = (body: unknown) => Response.json(body, { headers: { "Cache-Control": "private, max-age=60" } });
const unavailable = () => Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });

const seconds = (env: Env) => (env.YOUTUBE_API_KEY ? LIVE_SECONDS : FEED_SECONDS);

/** The channels worth asking for matches. A free Worker may send 50 requests at a time, and YouTube's API needs a few. */
export const BROADCASTING = LEAGUES.filter((l) => !l.quiet);

export async function matches(env: Env, ctx: ExecutionContext, country: string): Promise<Response> {
  const list = await cached<Checked>("matches-2", seconds(env), ctx, async () => {
    const all = await Promise.all(BROADCASTING.map((l) => feed(l, l.matchesAsVideos ? "videos" : "live", l.covers ? 15 : 8)));
    return check(merge(...all).filter((v) => v.match).slice(0, 3 * IDS_PER_CALL), env);
  });
  return list ? answer({ checked: list.checked, videos: forCountry(list.videos, country).slice(0, 60) }) : unavailable();
}

export async function videos(slug: string, env: Env, ctx: ExecutionContext, country: string): Promise<Response> {
  const league = getLeague(slug);
  if (!league) return Response.json({ error: "not_found" }, { status: 404 });
  const list = await cached<Checked>(`videos-2/${league.slug}`, seconds(env), ctx, async () => {
    const both = (l: League) => [feed(l, "live", 15), feed(l, "videos", 15)];
    const own = both(league);
    const others = broadcastersOf(league.slug).flatMap(both).map(async (part) => (await part).filter((v) => v.league === league.slug));
    return check(merge(...(await Promise.all([...own, ...others]))).slice(0, 2 * IDS_PER_CALL), env, league.slug);
  });
  return list ? answer({ checked: list.checked, videos: forCountry(list.videos, country) }) : unavailable();
}
