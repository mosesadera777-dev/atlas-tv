import { LEAGUES, getLeague } from "../src/content/leagues.ts";
import { feedUrl, merge, parseFeed, type Video } from "../src/lib/feed.ts";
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
const LIVE_SECONDS = 120;

async function feed(league: { slug: string; channel: string }, list: "videos" | "live", limit: number): Promise<Video[]> {
  try {
    const res = await fetch(feedUrl(league.channel, list), {
      signal: AbortSignal.timeout(10_000),
      cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": FEED_SECONDS, "404": FEED_SECONDS, "500-599": 0 } },
    });
    if (res.ok) return parseFeed(await res.text(), league.slug, list, limit);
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
  contentDetails?: { regionRestriction?: { allowed?: string[]; blocked?: string[] } };
}

/** Asks YouTube about up to 50 videos in one call, which costs 1 of 10,000 free units a day. */
export async function ask(list: Video[], key: string | undefined): Promise<Known[]> {
  if (!key || list.length === 0) return list;
  try {
    const url = new URL("https://www.googleapis.com/youtube/v3/videos");
    url.search = new URLSearchParams({ part: "snippet,status,contentDetails", id: list.slice(0, 50).map((v) => v.id).join(), key }).toString();
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return list;
    const found = new Map((await res.json<{ items: ApiVideo[] }>()).items.map((v) => [v.id, v]));
    return list.slice(0, 50).flatMap((v): Known[] => {
      const about = found.get(v.id);
      if (!about || about.status?.embeddable === false || about.snippet?.liveBroadcastContent === "upcoming") return [];
      return [{ ...v, live: about.snippet?.liveBroadcastContent === "live", ...about.contentDetails?.regionRestriction }];
    });
  } catch {
    return list;
  }
}

/** Takes out what YouTube does not show in the visitor's country. Live matches come first. */
export function forCountry(list: Known[], country: string): Video[] {
  return list
    .filter((v) => !country || ((!v.allowed || v.allowed.includes(country)) && !v.blocked?.includes(country)))
    .map(({ id, title, at, league, match, live }) => ({ id, title, at, league, match, live }))
    .sort((a, b) => Number(b.live ?? false) - Number(a.live ?? false) || b.at.localeCompare(a.at));
}

/** The answer depends on the country, so only the visitor's own browser may keep it. */
const answer = (body: unknown) => Response.json(body, { headers: { "Cache-Control": "private, max-age=60" } });
const unavailable = () => Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });

export async function matches(env: Env, ctx: ExecutionContext, country: string): Promise<Response> {
  const list = await cached<Known[]>("matches", env.YOUTUBE_API_KEY ? LIVE_SECONDS : FEED_SECONDS, ctx, async () => {
    const all = await Promise.all(LEAGUES.map((l) => feed(l, "live", 6)));
    // Without a key we cannot tell where a match is blocked, so leagues that block nearly everybody are left out.
    const found = merge(...all).filter((v) => v.match && (env.YOUTUBE_API_KEY || !getLeague(v.league)?.limited)).slice(0, 50);
    return found.length ? ask(found, env.YOUTUBE_API_KEY) : null;
  });
  return list ? answer({ checked: Boolean(env.YOUTUBE_API_KEY), videos: forCountry(list, country) }) : unavailable();
}

export async function videos(slug: string, env: Env, ctx: ExecutionContext, country: string): Promise<Response> {
  const league = getLeague(slug);
  if (!league) return Response.json({ error: "not_found" }, { status: 404 });
  const list = await cached<Known[]>(`videos/${league.slug}`, env.YOUTUBE_API_KEY ? LIVE_SECONDS : FEED_SECONDS, ctx, async () => {
    const found = merge(...(await Promise.all([feed(league, "live", 15), feed(league, "videos", 15)])));
    return found.length ? ask(found, env.YOUTUBE_API_KEY) : null;
  });
  return list ? answer({ checked: Boolean(env.YOUTUBE_API_KEY), videos: forCountry(list, country) }) : unavailable();
}
