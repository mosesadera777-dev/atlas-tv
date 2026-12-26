/**
 * Fetches results from openfootball (public domain) for the predictor, then replays them to see how good it is:
 * every match is forecast from results before that week only. Run: npm run data:predictor
 */
import { writeFile } from "node:fs/promises";
import { PREDICTOR_LEAGUES } from "../src/content/predictor.ts";
import { zonedToUtc } from "../src/lib/fixtures.ts";
import type { History } from "../src/lib/predictor/league.ts";
import { favourite, fitModel, forecast, outcomeOf, type Chances, type Outcome, type Played } from "../src/lib/predictor/model.ts";

interface Source {
  matches: { date: string; time?: string; team1: string; team2: string; score?: { ft?: [number, number] } }[];
}
const now = new Date();
const today = now.toISOString().slice(0, 10);
const year = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
/** Results needed before the replay makes its first forecast. */
const START = 300;
const WEEK = 7 * 864e5;
const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);

interface Tested {
  chances: Chances;
  outcome: Outcome;
}
/** `late` leaves out the newest results by that many weeks, to see what old results cost. */
function replay(played: Played[], late = 0): Tested[] {
  const tested: Tested[] = [];
  const games = new Map<number, number>();
  let next = 0;
  for (let week = Date.parse(played[START].day); week <= Date.parse(played.at(-1)!.day); week += WEEK) {
    const [from, to, known] = [dayOf(week), dayOf(week + WEEK), dayOf(week - late * WEEK)];
    for (; next < played.length && played[next].day < known; next++) for (const t of [played[next].home, played[next].away]) games.set(t, (games.get(t) ?? 0) + 1);
    const round = played.filter((m) => m.day >= from && m.day < to && Math.min(games.get(m.home) ?? 0, games.get(m.away) ?? 0) >= 3);
    const model = round.length > 0 ? fitModel(played.slice(0, next), known) : null;
    for (const m of round) {
      const chances = model && forecast(model, m.home, m.away);
      if (chances) tested.push({ chances, outcome: outcomeOf(m.score) });
    }
  }
  return tested;
}
const share = <T,>(list: T[], test: (t: T) => boolean) => Math.round((list.filter(test).length / list.length) * 1000) / 1000;
const right = (list: Tested[]) => share(list, (t) => favourite(t.chances) === t.outcome);
const logLoss = (list: Tested[]) => Math.round((list.reduce((s, t) => s - Math.log(t.chances[t.outcome]), 0) / list.length) * 10_000) / 10_000;

const done = await Promise.all(
  PREDICTOR_LEAGUES.map(async ({ slug, name, file, timeZone }) => {
    const seasons = await Promise.all(
      [year - 3, year - 2, year - 1, year].map(async (y) => {
        const url = `https://raw.githubusercontent.com/openfootball/football.json/master/${y}-${String(y + 1).slice(2)}/${file}.json`;
        const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
        if (!res.ok) throw new Error(`${url}: ${res.status}`);
        return ((await res.json()) as Source).matches;
      })
    );
    const all = seasons.flat();
    const teams = [...new Set(all.flatMap((m) => [m.team1, m.team2]))].sort();
    const id = new Map(teams.map((t, i) => [t, i]));
    const history: History = {
      season: `${year}-07-01`,
      teams,
      played: all.filter((m) => m.score?.ft).sort((a, b) => a.date.localeCompare(b.date)).map((m) => [m.date, id.get(m.team1)!, id.get(m.team2)!, ...m.score!.ft!]),
      plan: seasons[3]
        .filter((m) => !m.score?.ft && m.date >= today)
        .map((m): History["plan"][number] => [m.time ? zonedToUtc(m.date, m.time, timeZone) : m.date, id.get(m.team1)!, id.get(m.team2)!])
        .sort((a, b) => a[0].localeCompare(b[0])),
    };
    await writeFile(new URL(`../public/results/${slug}.json`, import.meta.url), JSON.stringify(history) + "\n");
    const played = history.played.map(([day, home, away, h, a]) => ({ day, home, away, score: [h, a] as [number, number] }));
    return { slug, name, until: history.played.at(-1)![0], tested: replay(played), late: replay(played, 13) };
  })
);
const all = done.flatMap((d) => d.tested);
const late = done.flatMap((d) => d.late);
const EDGES = [0, 0.4, 0.5, 0.6, 0.7, 1];
const report = {
  syncedAt: today,
  until: done.map((d) => d.until).sort().at(-1)!,
  matches: all.length,
  right: right(all),
  homeWins: share(all, (t) => t.outcome === "home"),
  logLoss: logLoss(all),
  /** With results that are three months old. */
  late: { matches: late.length, right: right(late), logLoss: logLoss(late) },
  leagues: done.map(({ slug, name, tested }) => ({ slug, name, matches: tested.length, right: right(tested) })),
  /** How often the favourite won, by the chance it was given. */
  said: EDGES.slice(1).map((to, i) => {
    const inside = all.filter(({ chances }) => {
      const best = Math.max(chances.home, chances.draw, chances.away);
      return best >= EDGES[i] && best < to;
    });
    return { from: EDGES[i], to, matches: inside.length, said: inside.reduce((s, t) => s + t.chances[favourite(t.chances)], 0) / inside.length, right: right(inside) };
  }),
};
await writeFile(new URL("../src/data/predictor.json", import.meta.url), JSON.stringify(report, null, 1) + "\n");
console.log(JSON.stringify(report, null, 1));
