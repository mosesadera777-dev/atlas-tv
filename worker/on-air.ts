import { SITE_URL } from "../src/config/site.ts";
import { PER_CALL, type OnAir } from "../src/lib/on-air.ts";
import { fromOurWorkflow } from "./github.ts";
import type { Env } from "./videos.ts";
import { NAME, resolve, youtube } from "./youtube-api.ts";

const FIELDS = "items(id,snippet(title,channelTitle,liveBroadcastContent),status/embeddable,contentDetails/regionRestriction,liveStreamingDetails(actualStartTime,actualEndTime,concurrentViewers))";
const HOURS = 3600_000;
/** On the air for longer than this, it is a television channel and not a program. */
const AROUND_THE_CLOCK = 10 * HOURS;

/** Broadcasts within these days, on so many of them, make a station that is on for some hours a day. */
const DAYS = 5;
const ON_DAYS = 3;

const old = (v: Item) => Date.now() - Date.parse(v.liveStreamingDetails?.actualStartTime ?? "") > AROUND_THE_CLOCK;

interface Item {
  id: string;
  snippet: { title: string; channelTitle: string; liveBroadcastContent?: string };
  status?: { embeddable?: boolean };
  liveStreamingDetails?: { actualStartTime?: string; actualEndTime?: string; concurrentViewers?: string };
  contentDetails?: { regionRestriction?: { allowed?: string[]; blocked?: string[] } };
}

/**
 * Which YouTube channels are on the air around the clock, and with "?any=1" also those that are
 * on the air just now, or were on most of the last days.
 * Costs about 3 of 10,000 free units a day for each channel, so only our own workflow may ask (scripts/channels.mts).
 */
export async function onAir(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST" || !(await fromOurWorkflow(request, SITE_URL))) return Response.json({ error: "forbidden" }, { status: 403 });
  const key = env.YOUTUBE_API_KEY;
  if (!key) return Response.json({ error: "no_key" }, { status: 503 });
  const names = await request.json<unknown>().catch(() => null);
  if (!Array.isArray(names) || names.length > PER_CALL || !names.every((n): n is string => typeof n === "string" && NAME.test(n)))
    return Response.json({ error: "bad_request" }, { status: 400 });

  const longEnough = new URL(request.url).searchParams.has("any") ? 0 : AROUND_THE_CLOCK;
  const ask = youtube(key);
  try {
    const found = await Promise.all(
      names.map(async (asked): Promise<OnAir | null> => {
        const channel = await resolve(ask, asked);
        if (!channel) return null;
        const listed = await ask<{ contentDetails: { videoId: string } }>("playlistItems", { part: "contentDetails", fields: "items/contentDetails/videoId", maxResults: "50", playlistId: `UULV${channel.slice(2)}` });
        if (listed.length === 0) return null;
        const items = await ask<Item>("videos", { part: "snippet,status,contentDetails,liveStreamingDetails", fields: FIELDS, id: listed.map((i) => i.contentDetails.videoId).join() });
        const live = items
          .filter((v) => v.snippet.liveBroadcastContent === "live" && v.status?.embeddable !== false && Date.now() - Date.parse(v.liveStreamingDetails?.actualStartTime ?? "") > longEnough)
          .sort((a, b) => Number(old(b)) - Number(old(a)) || Number(b.liveStreamingDetails?.concurrentViewers ?? 0) - Number(a.liveStreamingDetails?.concurrentViewers ?? 0))[0];
        if (!live && longEnough === 0) {
          const recent = items.filter((v) => v.status?.embeddable !== false && Date.now() - Date.parse(v.liveStreamingDetails?.actualEndTime ?? "") < DAYS * 24 * HOURS).sort((a, b) => b.liveStreamingDetails!.actualEndTime!.localeCompare(a.liveStreamingDetails!.actualEndTime!));
          const days = new Set(recent.map((v) => v.liveStreamingDetails!.actualEndTime!.slice(0, 10)));
          if (days.size < ON_DAYS) return null;
          const [v] = recent;
          return { asked, channel, title: v.snippet.title, video: v.id, name: v.snippet.channelTitle, hours: 0, last: v.liveStreamingDetails!.actualEndTime, ...v.contentDetails?.regionRestriction };
        }
        return live ? { asked, channel, title: live.snippet.title, video: live.id, name: live.snippet.channelTitle, hours: Math.floor((Date.now() - Date.parse(live.liveStreamingDetails?.actualStartTime ?? "")) / HOURS), ...live.contentDetails?.regionRestriction } : null;
      })
    );
    return Response.json(found.filter((f) => f !== null));
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 502 });
  }
}
