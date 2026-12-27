import { LEAGUES, broadcastersOf, getLeague, type League } from "../src/content/leagues.ts";
import { PARTS } from "../src/lib/live.ts";
import { byInterest, feedUrl, fileUnder, isMatch, merge, parseFeed, type Video } from "../src/lib/feed.ts";
import { cached } from "./cache.ts";

export interface Env {
  ASSETS: Fetcher;
  /** Optional, free: YouTube Data API v3. Adds what is live now and what is blocked where. */
  YOUTUBE_API_KEY?: string;
  /** Optional, free: football-data.org. Adds results and league tables. */
  FOOTBALL_DATA_KEY?: string;
  FOOTBALL?: DurableObjectNamespace;
  /** Optional: themoviedb.org. Free only while the site earns nothing; see README. */
  TMDB_API_KEY?: string;
  /** Optional, free, also for commercial use: trakt.tv. Films and series, with the box office. */
  TRAKT_CLIENT_ID?: string;
  TRAKT?: DurableObjectNamespace;
  /** Optional, free, also for commercial use: movieofthenight.com. What the streaming services show. */
  STREAMING_KEY?: string;
  STREAMING?: DurableObjectNamespace;
  /** Optional, free: the bot from @BotFather and the channel it posts to. */
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  TELEGRAM?: DurableObjectNamespace;
}

/** What the API knows about a video. Kept at the edge, never sent out as it is. */
interface Known extends Video {
  allowed?: string[];
  blocked?: string[];
}

const FEED_SECONDS = 600;
const LIVE_SECONDS = 300;
const IDS_PER_CALL = 50;
const DAY = 24 * 3600_000;
/** How far ahead planned matches are listed, and how long one may be late before we stop waiting. */
const AHEAD = 7 * DAY;
const LATE = 3 * 3600_000;
/** No match lasts longer. Some leagues forget to end the broadcast, and YouTube then calls it live for hours. */
const MATCH = 4 * 3600_000;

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

/** The channel's 50 newest broadcasts, planned ones included, for 1 unit. Without a key the feed has to do. */
async function schedule(league: League, key: string | undefined): Promise<Video[]> {
  if (key) {
    try {
      const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
      url.search = new URLSearchParams({ part: "snippet", maxResults: "50", playlistId: `UULV${league.channel.slice(2)}`, key }).toString();
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) throw new Error(`YouTube's API answers ${res.status}`);
      const { items } = await res.json<{ items: { snippet: { title: string; publishedAt: string; resourceId: { videoId: string } } }[] }>();
      return items.map(({ snippet: s }) => ({ id: s.resourceId.videoId, title: s.title, at: new Date(s.publishedAt).toISOString(), league: league.slug, match: isMatch(s.title, "live") }));
    } catch (error) {
      console.warn(`${league.slug} schedule: ${String(error)}`);
    }
  }
  return feed(league, "live", 15);
}

interface ApiVideo {
  id: string;
  snippet?: { liveBroadcastContent?: string };
  status?: { embeddable?: boolean };
  liveStreamingDetails?: { scheduledStartTime?: string; actualStartTime?: string };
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
      const wait = starts ? Date.parse(starts) - Date.now() : NaN;
      if (state === "upcoming" && !(v.match && wait > -LATE && wait < AHEAD)) return [];
      const began = about.liveStreamingDetails?.actualStartTime;
      const live = state === "live" && !(v.match && began && Date.now() - Date.parse(began) > MATCH);
      return [{ ...v, live, ...(starts && { starts }), ...about.contentDetails?.regionRestriction }];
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

/** Takes out what YouTube does not show in the visitor's country. Live comes first, then what starts next, then the newest. */
export function forCountry(list: Known[], country: string): Video[] {
  const seen = new Set<string>();
  return list
    .filter((v) => !country || ((!v.allowed || v.allowed.includes(country)) && !v.blocked?.includes(country)))
    .map(({ id, title, at, league, by, match, live, starts }) => ({ id, title, at, league, by, match, live, starts }))
    .sort(byInterest)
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

/** The channels worth asking for matches. A free Worker may send 50 requests at a time, so browsers ask for them in parts. */
const BROADCASTING = LEAGUES.filter((l) => !l.quiet);
const RECENT = 21 * DAY;

export async function matches(part: number, env: Env, ctx: ExecutionContext, country: string): Promise<Response> {
  const list = await cached<Checked>(`matches-4/${part}`, seconds(env), ctx, async () => {
    const channels = BROADCASTING.filter((_, i) => i % PARTS === part - 1);
    const all = await Promise.all(channels.map((l) => (l.busy ? schedule(l, env.YOUTUBE_API_KEY) : feed(l, l.matchesAsVideos ? "videos" : "live", l.covers ? 15 : 8))));
    const found = merge(...all).filter((v) => v.match);
    // What is live or planned was posted lately. Older matches only fill up a short list.
    const recent = found.filter((v) => Date.now() - Date.parse(v.at) < RECENT);
    return check((recent.length >= 30 ? recent : found).slice(0, 3 * IDS_PER_CALL), env);
  });
  if (!list) return unavailable();
  const open = forCountry(list.videos, country);
  const over = open.filter((v) => !v.live && !v.starts).slice(0, 40);
  return answer({ checked: list.checked, videos: [...open.filter((v) => v.live || v.starts).slice(0, 80), ...over] });
}

/** The newest of each channel first, then the second newest of each. Most broadcasters are closed in most countries, and one that posts a lot must not push out the one that is open. */
export function inTurns(lists: Video[][], limit: number): Video[] {
  const most = Math.max(0, ...lists.map((l) => l.length));
  return Array.from({ length: most }, (_, i) => lists.flatMap((l) => l[i] ?? [])).flat().slice(0, limit);
}

export async function videos(slug: string, env: Env, ctx: ExecutionContext, country: string): Promise<Response> {
  const league = getLeague(slug);
  if (!league) return Response.json({ error: "not_found" }, { status: 404 });
  const list = await cached<Checked>(`videos-5/${league.slug}`, seconds(env), ctx, async () => {
    // Those that never broadcast matches have nothing in their list of broadcasts.
    const both = (l: League) => l.quiet && l.covers ? [feed(l, "videos", 15)] : [l.busy ? schedule(l, env.YOUTUBE_API_KEY) : feed(l, "live", 15), feed(l, "videos", 15)];
    const own = merge(...(await Promise.all(both(league))));
    const others = await Promise.all(broadcastersOf(league.slug).map(async (b) => merge(...(await Promise.all(both(b)))).filter((v) => v.league === league.slug)));
    return check(merge(own, inTurns(others, 4 * IDS_PER_CALL - own.length)), env, league.slug);
  });
  return list ? answer({ checked: list.checked, videos: forCountry(list.videos, country) }) : unavailable();
}
