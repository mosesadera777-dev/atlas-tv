import PART_TIME from "../src/data/some-hours.json";
import type { LiveNow } from "../src/lib/on-air.ts";
import { cached } from "./cache.ts";
import type { Env } from "./videos.ts";
import { youtube } from "./youtube-api.ts";

interface Item {
  id: string;
  snippet: { liveBroadcastContent?: string };
  status?: { embeddable?: boolean };
  liveStreamingDetails?: { actualEndTime?: string; concurrentViewers?: string };
}
const known = new Set<string>(PART_TIME);

/**
 * What a station that broadcasts at YouTube for some hours a day has on now, or else its newest broadcast. Only for the
 * stations on our list, and at most once in ten minutes for each: 2 of YouTube's 10,000 free units a day.
 */
export async function liveNow(channel: string, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (!known.has(channel)) return Response.json({ error: "not_found" }, { status: 404 });
  if (!env.YOUTUBE_API_KEY) return Response.json({ error: "no_key" }, { status: 503 });
  const ask = youtube(env.YOUTUBE_API_KEY);
  try {
    const answer = await cached<LiveNow>(`live-now/${channel}`, 600, ctx, async () => {
      const listed = await ask<{ contentDetails: { videoId: string } }>("playlistItems", { part: "contentDetails", fields: "items/contentDetails/videoId", maxResults: "50", playlistId: `UULV${channel.slice(2)}` });
      if (listed.length === 0) return { video: null, live: false };
      const items = (
        await ask<Item>("videos", { part: "snippet,status,liveStreamingDetails", fields: "items(id,snippet/liveBroadcastContent,status/embeddable,liveStreamingDetails(actualEndTime,concurrentViewers))", id: listed.map((i) => i.contentDetails.videoId).join() })
      ).filter((v) => v.status?.embeddable !== false);
      const [live] = items.filter((v) => v.snippet.liveBroadcastContent === "live").sort((a, b) => Number(b.liveStreamingDetails?.concurrentViewers ?? 0) - Number(a.liveStreamingDetails?.concurrentViewers ?? 0));
      if (live) return { video: live.id, live: true };
      const ends = (v: Item) => v.liveStreamingDetails?.actualEndTime ?? "";
      const [last] = items.filter(ends).sort((a, b) => ends(b).localeCompare(ends(a)));
      return last ? { video: last.id, live: false, ended: ends(last) } : { video: null, live: false };
    });
    return Response.json(answer, { headers: { "Cache-Control": "public, max-age=300" } });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 502 });
  }
}
