import { BASE_PATH, SITE_URL } from "../src/config/site.ts";
import { matches, videos, type Env } from "./videos.ts";
import { PARTS } from "../src/lib/live.ts";
import { season } from "./season.ts";
import { library } from "./library.ts";
import { liveNow } from "./live-now.ts";
import { onAir } from "./on-air.ts";
import { stations } from "./stations.ts";
import { TelegramMemory, telegram } from "./telegram.ts";
import { StreamingMemory, freeElsewhere, streaming } from "./streaming.ts";
import { titles } from "./titles.ts";
import { TraktMemory } from "./trakt.ts";
import { FootballMemory, football } from "./football.ts";
import { table } from "./table.ts";
import { boxOffice, demand, newEpisodes, trailers } from "./lists.ts";

export { FootballMemory, StreamingMemory, TelegramMemory, TraktMemory };

/*
 * The site itself is static and is served without running this code. Only
 * /api/* arrives here (see run_worker_first in wrangler.jsonc). No video ever
 * passes through: browsers get it from YouTube or from the broadcaster.
 */
export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    const inside = url.pathname === BASE_PATH || url.pathname.startsWith(`${BASE_PATH}/`);
    // After a move to atlas-radio.com/tv, links to the old address still arrive. Its /api/ keeps answering.
    // The move is for good, but browsers look again after an hour, so that it could be undone.
    if (!inside && !url.pathname.startsWith("/api/") && url.hostname.endsWith(".workers.dev"))
      return new Response(null, { status: 301, headers: { Location: SITE_URL + url.pathname + url.search, "Cache-Control": "public, max-age=3600" } });
    const pathname = inside ? url.pathname.slice(BASE_PATH.length) : url.pathname;
    // The route also brings mistyped addresses such as /tvx. They get the "not found" page of this site.
    if (!pathname.startsWith("/api/")) return env.ASSETS.fetch(inside ? request : new Request(new URL(BASE_PATH + url.pathname, url), request));
    const [, , name, slug = ""] = pathname.split("/");
    if (name === "telegram") return telegram(slug, request, env);
    if (name === "on-air") return onAir(request, env);
    if (name === "library") return library(slug, request, env);
    if (request.method !== "GET") return Response.json({ error: "method_not_allowed" }, { status: 405 });
    const country = String((request.cf as { country?: string } | undefined)?.country ?? "");
    if (name === "matches") {
      const part = slug === "" ? 1 : Number(slug);
      if (Number.isInteger(part) && part >= 1 && part <= PARTS) return matches(part, env, ctx, country);
    }
    if (name === "football") return football(env, ctx, country);
    if (name === "videos") return videos(slug, env, ctx, country);
    if (name === "stations") return stations(country, ctx);
    if (name === "live-now") return liveNow(slug, env, ctx, country);
    if (name === "season") return season(slug, env, ctx);
    if (name === "box-office") return boxOffice(ctx);
    if (name === "demand") return demand(ctx);
    if (name === "new-episodes") return newEpisodes(ctx);
    if (name === "trailers") return trailers(ctx);
    if (name === "streaming") return streaming(pathname.split("/").slice(3).join("/"), env, ctx, country);
    if (name === "free") return freeElsewhere(env, ctx, country, url.searchParams.get("country") ?? "");
    if (name === "titles") return titles(pathname.split("/").slice(3), url.searchParams, env, ctx, country);
    if (name === "table") return table(slug, env, ctx);
    return Response.json({ error: "not_found" }, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
