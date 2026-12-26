import { SITE_URL } from "../src/config/site.ts";
import { PER_CALL, type OnAir } from "../src/lib/on-air.ts";
import { fromOurWorkflow } from "./github.ts";
import type { Env } from "./videos.ts";

const FIELDS = "items(id,snippet(title,channelTitle,liveBroadcastContent),status/embeddable,contentDetails/regionRestriction,liveStreamingDetails(actualStartTime,concurrentViewers))";
const HOURS = 3600_000;
/** On the air for longer than this, it is a television channel and not a program. */
const AROUND_THE_CLOCK = 10 * HOURS;

interface Item {
  id: string;
  snippet: { title: string; channelTitle: string; liveBroadcastContent?: string };
  status?: { embeddable?: boolean };
  liveStreamingDetails?: { actualStartTime?: string; concurrentViewers?: string };
  contentDetails?: { regionRestriction?: { allowed?: string[]; blocked?: string[] } };
}

/**
 * Which YouTube channels are on the air around the clock. Costs about 3 of 10,000 free units a day for each channel,
 * so only our own workflow may ask (scripts/channels.mts).
 */
export async function onAir(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST" || !(await fromOurWorkflow(request, SITE_URL))) return Response.json({ error: "forbidden" }, { status: 403 });
  const key = env.YOUTUBE_API_KEY;
  if (!key) return Response.json({ error: "no_key" }, { status: 503 });
  const names = await request.json<unknown>().catch(() => null);
  if (!Array.isArray(names) || names.length > PER_CALL || !names.every((n): n is string => typeof n === "string" && /^(UC[\w-]{22}|@[\w.%-]{3,60}|user\/[\w.%-]{2,60})$/.test(n)))
    return Response.json({ error: "bad_request" }, { status: 400 });

  // Only the fields we use: whole answers take longer to read than a free Worker may work.
  const ask = async <T,>(what: string, query: Record<string, string>): Promise<T[]> => {
    const url = new URL(`https://www.googleapis.com/youtube/v3/${what}`);
    url.search = new URLSearchParams({ ...query, key }).toString();
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (res.status === 404) return []; // a channel without broadcasts has no such list
    if (!res.ok) throw new Error(`YouTube's API answers ${res.status}`);
    return (await res.json<{ items?: T[] }>()).items ?? [];
  };
  try {
    const found = await Promise.all(
      names.map(async (asked): Promise<OnAir | null> => {
        let channel = asked;
        if (!asked.startsWith("UC")) {
          const name = decodeURIComponent(asked.replace("user/", ""));
          const [hit] = await ask<{ id: string }>("channels", { part: "id", fields: "items/id", [asked.startsWith("@") ? "forHandle" : "forUsername"]: name });
          if (!hit) return null;
          channel = hit.id;
        }
        const listed = await ask<{ contentDetails: { videoId: string } }>("playlistItems", { part: "contentDetails", fields: "items/contentDetails/videoId", maxResults: "50", playlistId: `UULV${channel.slice(2)}` });
        if (listed.length === 0) return null;
        const items = await ask<Item>("videos", { part: "snippet,status,contentDetails,liveStreamingDetails", fields: FIELDS, id: listed.map((i) => i.contentDetails.videoId).join() });
        const live = items
          .filter((v) => v.snippet.liveBroadcastContent === "live" && v.status?.embeddable !== false && Date.now() - Date.parse(v.liveStreamingDetails?.actualStartTime ?? "") > AROUND_THE_CLOCK)
          .sort((a, b) => Number(b.liveStreamingDetails?.concurrentViewers ?? 0) - Number(a.liveStreamingDetails?.concurrentViewers ?? 0))[0];
        return live ? { asked, channel, title: live.snippet.title, video: live.id, name: live.snippet.channelTitle, ...live.contentDetails?.regionRestriction } : null;
      })
    );
    return Response.json(found.filter((f) => f !== null));
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 502 });
  }
}
