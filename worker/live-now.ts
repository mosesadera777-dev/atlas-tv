import TUBES from "../src/data/tubes.json";
import type { LiveNow } from "../src/lib/on-air.ts";
import { cached } from "./cache.ts";
import type { Env } from "./videos.ts";
import { seconds, youtube, type Ask } from "./youtube-api.ts";

interface Item {
  id: string;
  snippet: { publishedAt: string; liveBroadcastContent?: string };
  status?: { embeddable?: boolean };
  contentDetails: { duration?: string; regionRestriction?: { allowed?: string[]; blocked?: string[] }; contentRating?: { ytRating?: string } };
  liveStreamingDetails?: { actualEndTime?: string; concurrentViewers?: string };
}
const FIELDS = "items(id,snippet(publishedAt,liveBroadcastContent),status/embeddable,contentDetails(duration,regionRestriction,contentRating/ytRating),liveStreamingDetails(actualEndTime,concurrentViewers))";
/** `at` is when the broadcast ended, or when the program came out. */
interface Shown {
  id: string;
  at: string;
  allowed?: string[];
  blocked?: string[];
}
export interface Shelf {
  live: Shown[];
  ended: Shown[];
  programs: Shown[];
}

const DAY = 86_400_000;
/** A broadcast older than this is no news. Then programs are better. */
const RECENT = 14 * DAY;
/** How many play one after the other. */
const IN_A_ROW = 20;
/** Shorter ones are trailers and clips. */
const SHORTEST = 120;

/** Two or four of YouTube's 10,000 free units a day. `listed` is the broadcast on our list, which may have begun long before the newest fifty. */
export async function readShelf(channel: string, ask: Ask, listed = "", now = Date.now()): Promise<Shelf> {
  const newest = async (list: string, also = "") => {
    const ids = await ask<{ contentDetails: { videoId: string } }>("playlistItems", { part: "contentDetails", fields: "items/contentDetails/videoId", maxResults: "50", playlistId: list + channel.slice(2) });
    const wanted = [...new Set([also, ...ids.map((i) => i.contentDetails.videoId)])].filter(Boolean).slice(0, 50);
    const items = wanted.length === 0 ? [] : await ask<Item>("videos", { part: "snippet,status,contentDetails,liveStreamingDetails", fields: FIELDS, id: wanted.join() });
    return items.filter((v) => v.status?.embeddable !== false && v.contentDetails.contentRating?.ytRating !== "ytAgeRestricted");
  };
  const shown = (v: Item, at: string): Shown => ({ id: v.id, at, ...v.contentDetails.regionRestriction });
  const byDate = (a: Shown, b: Shown) => b.at.localeCompare(a.at);

  const broadcasts = await newest("UULV", listed);
  const live = broadcasts
    .filter((v) => v.snippet.liveBroadcastContent === "live")
    .sort((a, b) => Number(b.liveStreamingDetails?.concurrentViewers ?? 0) - Number(a.liveStreamingDetails?.concurrentViewers ?? 0))
    .map((v) => shown(v, ""));
  const ended = broadcasts.flatMap((v) => (v.liveStreamingDetails?.actualEndTime ? [shown(v, v.liveStreamingDetails.actualEndTime)] : [])).sort(byDate).slice(0, IN_A_ROW);
  const forAll = (v: Shown) => !v.allowed && (v.blocked?.length ?? 0) <= 20;
  const enough = live.some(forAll) || ended.some((v) => forAll(v) && now - Date.parse(v.at) < RECENT);
  const programs = enough ? [] : (await newest("UULF")).filter((v) => (v.snippet.liveBroadcastContent ?? "none") === "none" && seconds(v.contentDetails.duration) >= SHORTEST).map((v) => shown(v, v.snippet.publishedAt));
  return { live, ended, programs: programs.sort(byDate).slice(0, IN_A_ROW) };
}

/** What a visitor in `country` may see of it. A station can have two broadcasts at once, such as its radio: then the one on our list counts. */
export function choose(shelf: Shelf, country = "", listed = "", now = Date.now()): LiveNow {
  const open = (list: Shown[]) => list.filter((v) => !country || ((!v.allowed || v.allowed.includes(country)) && !v.blocked?.includes(country)));
  const live = open(shelf.live);
  if (live.length > 0) return { video: (live.find((v) => v.id === listed) ?? live[0]).id, live: true };
  const [ended, programs] = [open(shelf.ended), open(shelf.programs)];
  const recent = ended.filter((v) => now - Date.parse(v.at) < RECENT);
  const list = recent.length > 0 ? recent : programs.length > 0 ? programs : ended;
  if (list.length === 0) return { video: null, live: false };
  return { video: list[0].id, live: false, ...(list === programs ? { posted: list[0].at } : { ended: list[0].at }), ...(list.length > 1 && { more: list.slice(1).map((v) => v.id) }) };
}

/** Only for the stations on our list. Each is looked up at most once in ten minutes, and once an hour if it has nothing but programs. */
export async function liveNow(channel: string, env: Env, ctx: ExecutionContext, country: string): Promise<Response> {
  const listed = (TUBES as Record<string, string>)[channel];
  if (listed === undefined) return Response.json({ error: "not_found" }, { status: 404 });
  if (!env.YOUTUBE_API_KEY) return Response.json({ error: "no_key" }, { status: 503 });
  try {
    const shelf = await cached<Shelf>(`shelf/${channel}`, listed ? 600 : 3600, ctx, () => readShelf(channel, youtube(env.YOUTUBE_API_KEY!), listed));
    return Response.json(choose(shelf!, country, listed), { headers: { "Cache-Control": "private, max-age=300" } });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 502 });
  }
}
