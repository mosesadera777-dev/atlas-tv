import { getLeague } from "../src/content/leagues.ts";
import type { Result, Standing, TableData } from "../src/lib/table-types.ts";
import { cached } from "./cache.ts";
import type { Env } from "./videos.ts";

interface ApiStandings {
  standings?: { type: string; table: { position: number; team: { shortName?: string; name: string }; playedGames: number; goalDifference: number; points: number }[] }[];
}
interface ApiMatches {
  matches?: { utcDate: string; status: string; homeTeam: { shortName?: string; name: string }; awayTeam: { shortName?: string; name: string }; score: { fullTime: { home: number | null; away: number | null } } }[];
}
const team = (t: { shortName?: string; name: string }) => t.shortName || t.name;

/** Results and the league table from football-data.org, for leagues in its free plan (10 calls a minute). */
export async function table(slug: string, env: Env, ctx: ExecutionContext): Promise<Response> {
  const code = getLeague(slug)?.data;
  if (!code || !env.FOOTBALL_DATA_KEY) return Response.json({ error: "not_available" }, { status: 404 });
  const headers = { "X-Auth-Token": env.FOOTBALL_DATA_KEY };
  const day = (offset: number) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
  const get = async <T>(path: string): Promise<T | null> => {
    try {
      const res = await fetch(`https://api.football-data.org/v4/competitions/${code}/${path}`, { headers, signal: AbortSignal.timeout(6000) });
      return res.ok ? await res.json<T>() : null;
    } catch {
      return null;
    }
  };
  const fresh = await cached<TableData>(`table/${slug}`, 900, ctx, async () => {
    const [ranks, played] = await Promise.all([get<ApiStandings>("standings"), get<ApiMatches>(`matches?dateFrom=${day(-8)}&dateTo=${day(1)}`)]);
    if (!ranks && !played) return null;
    const total = ranks?.standings?.filter((s) => s.type === "TOTAL") ?? [];
    const rows: Standing[] = total.length === 1
      ? total[0].table.map((r) => ({ place: r.position, team: team(r.team), played: r.playedGames, difference: r.goalDifference, points: r.points }))
      : [];
    const results: Result[] = (played?.matches ?? [])
      .filter((m) => m.status === "FINISHED" && m.score.fullTime.home !== null && m.score.fullTime.away !== null)
      .map((m) => ({ at: m.utcDate, home: team(m.homeTeam), away: team(m.awayTeam), score: [m.score.fullTime.home!, m.score.fullTime.away!] as [number, number] }))
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 12);
    // Only half of it came: better asked again soon than kept.
    return ranks && played ? { rows, results } : null;
  });
  // The last table beats none, for the moments when the ten calls are used up.
  const spare = `table-spare/${slug}`;
  const data = fresh ?? (await cached<TableData>(spare, 172800, ctx, async () => null));
  if (fresh) await cached(spare, 172800, ctx, async () => fresh);
  return data
    ? Response.json(data, { headers: { "Cache-Control": "public, max-age=300" } })
    : Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
