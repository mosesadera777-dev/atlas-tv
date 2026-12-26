import { matches, videos, type Env } from "./videos.ts";
import { PARTS } from "../src/lib/live.ts";
import { stations } from "./stations.ts";
import { table } from "./table.ts";

/*
 * The site itself is static and is served without running this code. Only
 * /api/* arrives here (see run_worker_first in wrangler.jsonc). No video ever
 * passes through: browsers get it from YouTube, Dailymotion or the broadcaster.
 */
export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (request.method !== "GET") return Response.json({ error: "method_not_allowed" }, { status: 405 });
    const [, , name, slug = ""] = pathname.split("/");
    const country = String((request.cf as { country?: string } | undefined)?.country ?? "");
    if (name === "matches") {
      const part = slug === "" ? 1 : Number(slug);
      if (Number.isInteger(part) && part >= 1 && part <= PARTS) return matches(part, env, ctx, country);
    }
    if (name === "videos") return videos(slug, env, ctx, country);
    if (name === "stations") return stations(ctx, country);
    if (name === "table") return table(slug, env, ctx);
    return Response.json({ error: "not_found" }, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
