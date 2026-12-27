import { SITE_URL } from "../src/config/site.ts";
import type { About, Listed } from "../src/lib/library-types.ts";
import { fromOurWorkflow } from "./github.ts";
import type { Env } from "./videos.ts";
import { NAME, byName, youtube } from "./youtube-api.ts";

const seconds = (iso = "") => {
  const [, d, h, m, s] = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso) ?? [];
  return Number(d ?? 0) * 86400 + Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0);
};

/**
 * What YouTube knows about channels and their videos, for our own workflow "Films" only.
 * /api/library/channels: 1 of 10,000 free units a day for each name. /api/library/uploads: 1 unit for each 50 videos.
 */
export async function library(what: string, request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST" || !(await fromOurWorkflow(request, SITE_URL))) return Response.json({ error: "forbidden" }, { status: 403 });
  if (!env.YOUTUBE_API_KEY) return Response.json({ error: "no_key" }, { status: 503 });
  const ask = youtube(env.YOUTUBE_API_KEY);
  const list = await request.json<unknown>().catch(() => null);
  const strings = (pattern: RegExp, most: number) => Array.isArray(list) && list.length > 0 && list.length <= most && list.every((n) => typeof n === "string" && pattern.test(n));
  try {
    if (what === "channels" && strings(NAME, 30)) {
      interface Item {
        id: string;
        snippet: { title: string; description: string; customUrl?: string; country?: string };
        statistics: { subscriberCount?: string; videoCount?: string };
      }
      const found = await Promise.all(
        (list as string[]).map(async (asked): Promise<About | null> => {
          const [c] = await ask<Item>("channels", { part: "snippet,statistics", fields: "items(id,snippet(title,description,customUrl,country),statistics(subscriberCount,videoCount))", ...byName(asked) });
          return c ? { asked, channel: c.id, name: c.snippet.title, handle: c.snippet.customUrl, country: c.snippet.country, about: c.snippet.description.slice(0, 1000), subscribers: Number(c.statistics.subscriberCount ?? 0), videos: Number(c.statistics.videoCount ?? 0) } : null;
        })
      );
      return Response.json(found.filter((f) => f !== null));
    }
    // IDs of videos, 50 at a time, up to four groups
    if (what === "videos" && strings(/^[\w-]{11}$/, 200)) {
      interface Item {
        id: string;
        snippet: { title: string; publishedAt: string; channelId: string; defaultAudioLanguage?: string; liveBroadcastContent?: string };
        statistics?: { viewCount?: string };
        status?: { embeddable?: boolean };
        contentDetails: { duration?: string; regionRestriction?: { allowed?: string[]; blocked?: string[] }; contentRating?: { ytRating?: string } };
      }
      const groups = Array.from({ length: Math.ceil((list as string[]).length / 50) }, (_, i) => (list as string[]).slice(i * 50, i * 50 + 50));
      const fields = "items(id,snippet(title,publishedAt,channelId,defaultAudioLanguage,liveBroadcastContent),status/embeddable,statistics/viewCount,contentDetails(duration,regionRestriction,contentRating/ytRating))";
      const items = (await Promise.all(groups.map((g) => ask<Item>("videos", { part: "snippet,status,statistics,contentDetails", fields, id: g.join() })))).flat();
      return Response.json(
        items
          // Videos for adults and those that may not play on other sites are of no use here.
          .filter((v) => v.status?.embeddable !== false && v.contentDetails.contentRating?.ytRating !== "ytAgeRestricted" && (v.snippet.liveBroadcastContent ?? "none") === "none")
          .map((v): Listed => ({ id: v.id, title: v.snippet.title, at: v.snippet.publishedAt, channel: v.snippet.channelId, seconds: seconds(v.contentDetails.duration), views: Number(v.statistics?.viewCount ?? 0), language: v.snippet.defaultAudioLanguage, ...v.contentDetails.regionRestriction }))
      );
    }
    // Pages of a channel's videos: ["UC…", "page token" or ""]
    if (what === "uploads" && Array.isArray(list) && /^UC[\w-]{22}$/.test(String(list[0])) && /^[\w-]{0,200}$/.test(String(list[1] ?? ""))) {
      const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
      url.search = new URLSearchParams({ part: "contentDetails", fields: "nextPageToken,items/contentDetails/videoId", maxResults: "50", playlistId: `UULF${String(list[0]).slice(2)}`, key: env.YOUTUBE_API_KEY, ...(list[1] ? { pageToken: String(list[1]) } : {}) }).toString();
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (res.status === 404) return Response.json({ ids: [] });
      if (!res.ok) throw new Error(`YouTube's API answers ${res.status}`);
      const page = await res.json<{ nextPageToken?: string; items?: { contentDetails: { videoId: string } }[] }>();
      return Response.json({ ids: (page.items ?? []).map((i) => i.contentDetails.videoId), next: page.nextPageToken });
    }
    // Playlists of a channel, ["UC…", "page token"], or videos of a playlist in its own order, ["PL…", "page token"]
    if (what === "playlists" && Array.isArray(list) && /^(UC[\w-]{22}|PL[\w-]{10,50})$/.test(String(list[0])) && /^[\w-]{0,200}$/.test(String(list[1] ?? ""))) {
      const name = String(list[0]);
      const whole = name.startsWith("UC");
      const url = new URL(`https://www.googleapis.com/youtube/v3/${whole ? "playlists" : "playlistItems"}`);
      const query: Record<string, string> = whole
        ? { part: "snippet,contentDetails", fields: "nextPageToken,items(id,snippet(title,publishedAt),contentDetails/itemCount)", channelId: name }
        : { part: "contentDetails", fields: "nextPageToken,items/contentDetails/videoId", playlistId: name };
      url.search = new URLSearchParams({ ...query, maxResults: "50", key: env.YOUTUBE_API_KEY, ...(list[1] ? { pageToken: String(list[1]) } : {}) }).toString();
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (res.status === 404) return Response.json({ lists: [], ids: [] });
      if (!res.ok) throw new Error(`YouTube's API answers ${res.status}`);
      const page = await res.json<{ nextPageToken?: string; items?: { id: string; snippet?: { title: string; publishedAt: string }; contentDetails: { videoId?: string; itemCount?: number } }[] }>();
      const items = page.items ?? [];
      return Response.json(whole ? { lists: items.map((i) => ({ id: i.id, title: i.snippet!.title, at: i.snippet!.publishedAt, count: i.contentDetails.itemCount ?? 0 })), next: page.nextPageToken } : { ids: items.map((i) => i.contentDetails.videoId), next: page.nextPageToken });
    }
    return Response.json({ error: "bad_request" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 502 });
  }
}
