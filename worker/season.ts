import { getPredictorLeague } from "../src/content/predictor.ts";
import type { Season } from "../src/lib/predictor/league.ts";
import { cached } from "./cache.ts";
import type { Env } from "./videos.ts";

interface ApiMatches {
  matches?: { utcDate: string; status: string; homeTeam: { name: string | null }; awayTeam: { name: string | null }; score: { fullTime: { home: number | null; away: number | null } } }[];
}

/** Confirmed times are marked TIMED. Some leagues are never marked, but close to the match their times are right. */
const SOON = 10 * 864e5;
const isTimed = (at: string, status: string) => status === "TIMED" || (!at.endsWith("T00:00:00Z") && Date.parse(at) - Date.now() < SOON);

/** This season's results and plan from football-data.org, for the predictor. */
export async function season(slug: string, env: Env, ctx: ExecutionContext): Promise<Response> {
  const code = getPredictorLeague(slug)?.code;
  if (!code || !env.FOOTBALL_DATA_KEY) return Response.json({ error: "not_available" }, { status: 404 });
  const key = env.FOOTBALL_DATA_KEY;
  // Eight leagues, ten calls a minute: a long stay at the edge keeps well below that.
  const fresh = await cached<Season>(`season/${slug}`, 3600, ctx, async () => {
    try {
      const res = await fetch(`https://api.football-data.org/v4/competitions/${code}/matches`, { headers: { "X-Auth-Token": key }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) return null;
      const { matches = [] } = await res.json<ApiMatches>();
      const useful = matches.flatMap((m): Season["matches"] => {
        const { home, away } = m.score.fullTime;
        const teams = { at: m.utcDate, home: m.homeTeam.name ?? "", away: m.awayTeam.name ?? "" };
        if (!teams.home || !teams.away) return [];
        if (m.status === "FINISHED" && home !== null && away !== null) return [{ ...teams, timed: true, score: [home, away] }];
        return m.status === "TIMED" || m.status === "SCHEDULED" ? [{ ...teams, timed: isTimed(m.utcDate, m.status) }] : [];
      });
      return useful.length > 0 ? { matches: useful } : null;
    } catch {
      return null;
    }
  });
  // Yesterday's answer beats none, for the moments when the ten calls are used up.
  const spare = `season-spare/${slug}`;
  const data = fresh ?? (await cached<Season>(spare, 86400, ctx, async () => null));
  if (fresh) await cached(spare, 86400, ctx, async () => fresh);
  return data
    ? Response.json(data, { headers: { "Cache-Control": "public, max-age=900" } })
    : Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
