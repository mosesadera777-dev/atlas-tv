import { favourite, fitModel, forecast, outcomeOf, type Chances, type Model, type Played } from "./model.ts";
import { findTeam } from "./teams.ts";

/** What public/results holds for a league. Teams are numbered by their place in `teams`. */
export interface History {
  /** First day of the current season. */
  season: string;
  teams: string[];
  played: [day: string, home: number, away: number, homeGoals: number, awayGoals: number][];
  /** Still to be played when the file was made. The time is in UTC, and missing until the league sets it. */
  plan: [when: string, home: number, away: number][];
}
/** The current season from the Worker, more recent than the file. */
export interface Season {
  matches: { at: string; timed: boolean; home: string; away: string; score?: [number, number] }[];
}
export interface Planned {
  /** A day, or a time in UTC. */
  when: string;
  home: number;
  away: number;
}
export interface Checked extends Played {
  chances: Chances;
}
export interface League {
  teams: string[];
  /** Teams that play this season. */
  current: number[];
  model: Model;
  plan: Planned[];
  /** Day of the newest result. */
  until: string;
  /** Last five results of each team, newest last: W, D or L. */
  form: Record<number, string>;
  /** The newest results, with the forecast that results before them gave. */
  checked: Checked[];
}
const CHECKED = 10;

/** Adds what happened since the file was made. */
export function update(history: History, { matches }: Season): History {
  if (matches.length === 0) return history;
  const teams = [...history.teams];
  const number = new Map<string, number>();
  const id = (name: string) => {
    let n = number.get(name);
    if (n === undefined) {
      const known = findTeam(name, history.teams);
      n = known === undefined ? teams.push(name) - 1 : teams.indexOf(known);
      number.set(name, n);
    }
    return n;
  };
  const played = new Map<string, History["played"][number]>();
  for (const p of history.played) if (p[0] >= history.season) played.set(`${p[1]}-${p[2]}`, p);
  const plan: History["plan"] = [];
  for (const m of matches) {
    const pair: [number, number] = [id(m.home), id(m.away)];
    if (m.score) played.set(pair.join("-"), [m.at.slice(0, 10), ...pair, ...m.score]);
    else plan.push([m.timed ? m.at : m.at.slice(0, 10), ...pair]);
  }
  return { ...history, teams, plan, played: [...history.played.filter((p) => p[0] < history.season), ...played.values()] };
}

/** `today` is a day such as 2026-12-26. Null when there are too few results. */
export function readLeague(history: History, today: string): League | null {
  const played: Played[] = history.played
    .map(([day, home, away, h, a]) => ({ day, home, away, score: [h, a] as [number, number] }))
    .sort((a, b) => a.day.localeCompare(b.day));
  const model = fitModel(played, new Date(Date.parse(today) + 864e5).toISOString().slice(0, 10));
  if (!model) return null;
  const last = played.slice(-CHECKED);
  // One fit, from before the oldest of them, so that none of these results was known.
  const before = fitModel(played, last[0].day);
  const checked = last
    .flatMap((m) => {
      const chances = before && forecast(before, m.home, m.away);
      return chances ? [{ ...m, chances: { home: chances.home, draw: chances.draw, away: chances.away } }] : [];
    })
    .reverse();
  const form: Record<number, string> = {};
  for (const m of played) {
    if (m.day < history.season) continue;
    const o = outcomeOf(m.score);
    form[m.home] = ((form[m.home] ?? "") + (o === "home" ? "W" : o === "draw" ? "D" : "L")).slice(-5);
    form[m.away] = ((form[m.away] ?? "") + (o === "away" ? "W" : o === "draw" ? "D" : "L")).slice(-5);
  }
  const plan = history.plan
    .filter(([when]) => when.slice(0, 10) >= today)
    .map(([when, home, away]) => ({ when, home, away }))
    .sort((a, b) => a.when.localeCompare(b.when));
  const current = [...new Set([...played.filter((m) => m.day >= history.season), ...plan].flatMap((m) => [m.home, m.away]))];
  return { teams: history.teams, current, model, plan, until: played.at(-1)!.day, form, checked };
}

export const wasRight = (m: Checked): boolean => favourite(m.chances) === outcomeOf(m.score);
