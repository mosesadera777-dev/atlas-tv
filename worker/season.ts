import { getPredictorLeague } from "../src/content/predictor.ts";
import type { Season } from "../src/lib/predictor/league.ts";
import { cached } from "./cache.ts";
import type { Env } from "./videos.ts";

interface ApiMatches {
  matches?: { utcDate: string; status: string; homeTeam: { name: string | null }; awayTeam: { name: string | null }; score: { fullTime: { home: number | null; away: number | null } } }[];
}

/** This season's results and plan from football-data.org, for the predictor. */
export async function season(slug: string, env: Env, ctx: ExecutionContext): Promise<Response> {
  const code = getPredictorLeague(slug)?.code;
  if (!code || !env.FOOTBALL_DATA_KEY) return Response.json({ error: "not_available" }, { status: 404 });
  const key = env.FOOTBALL_DATA_KEY;
  // Eight leagues, ten calls a minute: a long stay at the edge keeps well below that.
  const data = await cached<Season>(`season/${slug}`, 3600, ctx, async () => {
    try {
      const res = await fetch(`https://api.football-data.org/v4/competitions/${code}/matches`, { headers: { "X-Auth-Token": key }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) return null;
      const { matches = [] } = await res.json<ApiMatches>();
      const useful = matches.flatMap((m): Season["matches"] => {
        const { home, away } = m.score.fullTime;
        const teams = { at: m.utcDate, home: m.homeTeam.name ?? "", away: m.awayTeam.name ?? "" };
        if (!teams.home || !teams.away) return [];
        if (m.status === "FINISHED" && home !== null && away !== null) return [{ ...teams, timed: true, score: [home, away] }];
        // SCHEDULED has a day but no confirmed time yet, TIMED has both.
        return m.status === "TIMED" || m.status === "SCHEDULED" ? [{ ...teams, timed: m.status === "TIMED" }] : [];
      });
      return useful.length > 0 ? { matches: useful } : null;
    } catch {
      return null;
    }
  });
  return data
    ? Response.json(data, { headers: { "Cache-Control": "public, max-age=900" } })
    : Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
