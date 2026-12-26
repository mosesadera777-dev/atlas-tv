/**
 * The forecast model, from PitchEdge. Two views of a match are mixed:
 *
 * 1. Goals (Dixon and Coles, 1997). Every team has an attack and a defence, 1 being the league's average. They are
 *    fitted to past scores by weighted Poisson likelihood; a match counts half as much after HALF_LIFE days.
 * 2. Elo. A rating that moves after every result, turned into chances by an ordered logit fitted to the same results.
 *
 * HALF_LIFE and ELO_SHARE were chosen by replaying past seasons, each match forecast from earlier results only.
 * `npm run data:predictor` repeats that and writes the outcome to src/data/predictor.json.
 */
export interface Played {
  day: string;
  home: number;
  away: number;
  score: [number, number];
}
export interface Chances {
  home: number;
  draw: number;
  away: number;
}
export type Outcome = keyof Chances;
export interface TeamStrength {
  /** Goals scored and conceded relative to an average team. */
  attack: number;
  defence: number;
  elo: number;
}
export interface Model {
  /** By team number. Teams without results are missing. */
  teams: Record<number, TeamStrength>;
  homeAdvantage: number;
  scale: number;
  rho: number;
  link: { a: number; c: number };
}
export interface Forecast extends Chances {
  goals: [number, number];
  over25: number;
  bothScore: number;
  /** The likeliest exact scores, best first. */
  scores: { score: [number, number]; chance: number }[];
}

export const HALF_LIFE = 240;
export const ELO_SHARE = 0.35;
/** Matches needed before a league is forecast. */
export const MIN_MATCHES = 100;
/** Average games given to every team, so that a few results cannot make it look extreme. */
const PRIOR_GAMES = 3;
const ROUNDS = 60;
const MAX_GOALS = 10;
const ELO_START = 1500;
const ELO_HOME = 65;
const ELO_STEP = 20;
const DAY = 864e5;

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
export const outcomeOf = ([h, a]: [number, number]): Outcome => (h > a ? "home" : h < a ? "away" : "draw");
/** The likeliest outcome. */
export const favourite = (c: Chances): Outcome => (c.home >= c.draw && c.home >= c.away ? "home" : c.away >= c.draw ? "away" : "draw");

/** Low scores happen more or less often than two independent sides would produce. */
function lowScore(h: number, a: number, x: number, y: number, rho: number): number {
  if (h === 0 && a === 0) return 1 - x * y * rho;
  if (h === 0 && a === 1) return 1 + x * rho;
  if (h === 1 && a === 0) return 1 + y * rho;
  return h === 1 && a === 1 ? 1 - rho : 1;
}

function eloChances(gap: number, { a, c }: Model["link"]): Chances {
  const x = (a * gap) / 400;
  const home = sigmoid(x - c);
  const away = sigmoid(-x - c);
  const draw = Math.max(0.01, 1 - home - away);
  const all = home + draw + away;
  return { home: home / all, draw: draw / all, away: away / all };
}

/** Ratings after the last result, and the rating gap before each one. */
export function runElo(played: Played[]): { ratings: Record<number, number>; gaps: number[] } {
  const ratings: Record<number, number> = {};
  const gaps = played.map(({ home, away, score }) => {
    const h = (ratings[home] ??= ELO_START);
    const a = (ratings[away] ??= ELO_START);
    const gap = h + ELO_HOME - a;
    const by = Math.abs(score[0] - score[1]);
    const result = { home: 1, draw: 0.5, away: 0 }[outcomeOf(score)];
    const move = ELO_STEP * (by < 2 ? 1 : by === 2 ? 1.5 : (11 + by) / 8) * (result - 1 / (1 + 10 ** (-gap / 400)));
    ratings[home] = h + move;
    ratings[away] = a - move;
    return gap;
  });
  return { ratings, gaps };
}

function fitLink(played: Played[], gaps: number[]): Model["link"] {
  let best = { a: 2.3, c: 0.6 };
  let top = -Infinity;
  for (let i = 0; i <= 12; i++) {
    for (let j = 0; j <= 14; j++) {
      const link = { a: 1 + i * 0.25, c: 0.3 + j * 0.05 };
      const fit = sum(played.map((m, k) => Math.log(Math.max(1e-9, eloChances(gaps[k], link)[outcomeOf(m.score)]))));
      if (fit > top) [top, best] = [fit, link];
    }
  }
  return best;
}

/** `played` must be in order of date. Results from `asOf` on are ignored. Null when there is too little to go on. */
export function fitModel(all: Played[], asOf: string): Model | null {
  const played = all.filter((m) => m.day < asOf);
  if (played.length < MIN_MATCHES) return null;
  const { ratings, gaps } = runElo(played);
  const ids = Object.keys(ratings).map(Number);
  const at = new Map(ids.map((id, i) => [id, i]));
  const m = played.map((p) => ({
    h: at.get(p.home)!,
    a: at.get(p.away)!,
    x: p.score[0],
    y: p.score[1],
    w: 0.5 ** ((Date.parse(asOf) - Date.parse(p.day)) / DAY / HALF_LIFE),
  }));
  const weight = sum(m.map((r) => r.w));
  const homeGoals = sum(m.map((r) => r.w * r.x));
  const awayGoals = sum(m.map((r) => r.w * r.y));
  const prior = (PRIOR_GAMES * (homeGoals + awayGoals)) / (2 * weight);
  let attack = ids.map(() => 1);
  let defence = ids.map(() => 1);
  let scale = Math.max(0.2, awayGoals / weight);
  let home = Math.max(0.5, homeGoals / Math.max(1e-9, awayGoals));

  // Each value in turn becomes goals seen over goals expected, given all the others.
  const ratio = (add: (seen: number[], due: number[]) => void) => {
    const seen = ids.map(() => prior);
    const due = ids.map(() => prior);
    add(seen, due);
    const raw = seen.map((v, i) => v / due[i]);
    const middle = Math.exp(sum(raw.map(Math.log)) / raw.length);
    return [raw, raw.map((v) => v / middle)];
  };
  for (let round = 0; round < ROUNDS; round++) {
    const [rawAttack, nextAttack] = ratio((seen, due) => {
      for (const r of m) {
        seen[r.h] += r.w * r.x;
        due[r.h] += r.w * scale * home * defence[r.a];
        seen[r.a] += r.w * r.y;
        due[r.a] += r.w * scale * defence[r.h];
      }
    });
    const [, nextDefence] = ratio((seen, due) => {
      for (const r of m) {
        seen[r.a] += r.w * r.x;
        due[r.a] += r.w * scale * home * rawAttack[r.h];
        seen[r.h] += r.w * r.y;
        due[r.h] += r.w * scale * rawAttack[r.a];
      }
    });
    attack = nextAttack;
    defence = nextDefence;
    const homeDue = sum(m.map((r) => r.w * attack[r.h] * defence[r.a]));
    const awayDue = sum(m.map((r) => r.w * attack[r.a] * defence[r.h]));
    scale = (homeGoals + awayGoals) / (home * homeDue + awayDue);
    home = homeGoals / (scale * homeDue);
  }

  let rho = 0;
  let top = -Infinity;
  const low = m.filter((r) => r.x < 2 && r.y < 2);
  for (let i = -20; i <= 20; i++) {
    const fit = sum(low.map((r) => {
      const t = lowScore(r.x, r.y, scale * home * attack[r.h] * defence[r.a], scale * attack[r.a] * defence[r.h], i / 100);
      return t > 0 ? r.w * Math.log(t) : -Infinity;
    }));
    if (fit > top) [top, rho] = [fit, i / 100];
  }
  const teams = Object.fromEntries(ids.map((id, i) => [id, { attack: attack[i], defence: defence[i], elo: ratings[id] }]));
  return { teams, homeAdvantage: home, scale, rho, link: fitLink(played, gaps) };
}

function poisson(mean: number): number[] {
  const out = [Math.exp(-mean)];
  for (let k = 1; k <= MAX_GOALS; k++) out.push((out[k - 1] * mean) / k);
  return out;
}

/** Null when either team has no results yet. */
export function forecast(model: Model, home: number, away: number): Forecast | null {
  const h = model.teams[home];
  const a = model.teams[away];
  if (!h || !a) return null;
  const x = model.scale * model.homeAdvantage * h.attack * a.defence;
  const y = model.scale * a.attack * h.defence;
  const rho = Math.min(1, 1 / (x * y), Math.max(-1 / x, -1 / y, model.rho));
  const px = poisson(x);
  const py = poisson(y);
  const cells = px.flatMap((p, i) => py.map((q, j) => ({ score: [i, j] as [number, number], chance: p * q * lowScore(i, j, x, y, rho) })));
  const all = sum(cells.map((c) => c.chance));
  const share = (test: (h: number, a: number) => boolean) => sum(cells.filter((c) => test(...c.score)).map((c) => c.chance)) / all;
  const elo = eloChances(h.elo + ELO_HOME - a.elo, model.link);
  const mix = (goals: number, rating: number) => (1 - ELO_SHARE) * goals + ELO_SHARE * rating;
  return {
    home: mix(share((i, j) => i > j), elo.home),
    draw: mix(share((i, j) => i === j), elo.draw),
    away: mix(share((i, j) => i < j), elo.away),
    goals: [x, y],
    over25: share((i, j) => i + j > 2),
    bothScore: share((i, j) => i > 0 && j > 0),
    scores: cells.sort((p, q) => q.chance - p.chance).slice(0, 3).map((c) => ({ score: c.score, chance: c.chance / all })),
  };
}

/** Whole percentages that add up to 100. */
export function percentages({ home, draw, away }: Chances): Chances {
  const raw = { home: home * 100, draw: draw * 100, away: away * 100 };
  const out = { home: Math.floor(raw.home), draw: Math.floor(raw.draw), away: Math.floor(raw.away) };
  const keys = (["home", "draw", "away"] as const).toSorted((p, q) => raw[q] - out[q] - (raw[p] - out[p]));
  for (let i = 0, rest = 100 - out.home - out.draw - out.away; i < rest; i++) out[keys[i]]++;
  return out;
}
