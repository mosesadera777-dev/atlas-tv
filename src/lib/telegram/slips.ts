import type { Forecast } from "../predictor/model.ts";

/** What a leg of a slip can say about a match. The rules are PitchEdge's. */
export type Market = "HOME" | "AWAY" | "DC_1X" | "DC_X2" | "DNB_HOME" | "DNB_AWAY" | "OVER_1_5" | "UNDER_3_5";
export type Result = "WON" | "LOST" | "VOID";

export interface Match {
  league: string;
  /** Names as in the results, and kick-off in UTC. */
  home: string;
  away: string;
  at: string;
  forecast: Forecast;
}
export interface Leg extends Omit<Match, "forecast"> {
  market: Market;
  /** The chance that it does not lose. */
  chance: number;
  odds: number;
  result?: Result;
  score?: [number, number];
}
export interface Slip {
  kind: "daily" | "weekly";
  /** 2026-12-27, or 2026-W52. */
  key: string;
  legs: Leg[];
  /** When the last leg was graded. */
  graded?: string;
  /** What PitchEdge, where the predictor comes from, had already posted of it. */
  announced?: "slip" | "all";
}

const DAY = 864e5;
const MAX_TOTALS = 2;
export const DAILY_LEGS = 5;
const WEEKLY = { most: 6, least: 3 };
/** A match that is not played by then does not count. */
const VOID_AFTER = 2 * DAY;

export const dayKey = (t: number): string => new Date(t).toISOString().slice(0, 10);
/** Midnight of the Monday of that week, in UTC. */
export const mondayOf = (t: number): number => Date.parse(dayKey(t)) - ((new Date(t).getUTCDay() + 6) % 7) * DAY;
/** ISO week, such as 2026-W53. Its Thursday decides the year. */
export function weekKey(t: number): string {
  const thursday = mondayOf(t) + 3 * DAY;
  const year = new Date(thursday).getUTCFullYear();
  return `${year}-W${String(Math.floor((thursday - Date.UTC(year, 0, 1)) / DAY / 7) + 1).padStart(2, "0")}`;
}

const isTotal = (m: Market) => m === "OVER_1_5" || m === "UNDER_3_5";

function markets({ home: h, draw: d, away: a, goals }: Forecast): { market: Market; chance: number; odds: number }[] {
  const mean = goals[0] + goals[1];
  const upTo = (n: number) => {
    let term = Math.exp(-mean);
    let all = term;
    for (let k = 1; k <= n; k++) all += term *= mean / k;
    return all;
  };
  const plain = (market: Market, chance: number) => ({ market, chance, odds: 1 / chance });
  return [
    plain("HOME", h), plain("AWAY", a), plain("DC_1X", h + d), plain("DC_X2", d + a),
    // The stake comes back after a draw.
    { market: "DNB_HOME", chance: h + d, odds: (1 - d) / h },
    { market: "DNB_AWAY", chance: a + d, odds: (1 - d) / a },
    plain("OVER_1_5", 1 - upTo(1)), plain("UNDER_3_5", upTo(3)),
  ];
}

function choose(matches: Match[], most: number, rule: { odds: number; chance: number; steady: boolean }, first: Leg[] = []): Leg[] {
  const worth = (l: Leg) => l.chance + (rule.steady ? (/^HOME$|DC_1X|DNB_HOME/.test(l.market) ? 0.02 : 0) + (/^DC/.test(l.market) ? 0.01 : 0) : 0);
  const all = matches
    .flatMap(({ forecast, ...m }) => markets(forecast).map((x): Leg => ({ ...m, ...x })))
    .filter((l) => l.odds >= rule.odds && l.chance >= rule.chance)
    .sort((x, y) => worth(y) - worth(x) || x.at.localeCompare(y.at) || x.home.localeCompare(y.home) || x.market.localeCompare(y.market));
  const legs = [...first];
  for (const l of all) {
    if (legs.length === most) break;
    if (legs.some((p) => p.home === l.home && p.away === l.away)) continue;
    if (isTotal(l.market) && legs.filter((p) => isTotal(p.market)).length === MAX_TOTALS) continue;
    legs.push(l);
  }
  return legs;
}
const inOrder = (legs: Leg[]) => legs.toSorted((a, b) => a.at.localeCompare(b.at) || a.home.localeCompare(b.home));

/** The five safest legs of today. When today has too few, the next two days fill up. Null when today has none. */
export function dailySlip(matches: Match[], now: number): Slip | null {
  const key = dayKey(now);
  const rule = { odds: 1.2, chance: 0.55, steady: false };
  const soon = matches.filter((m) => Date.parse(m.at) > now && Date.parse(m.at) <= now + 2 * DAY);
  const first = choose(soon.filter((m) => m.at.startsWith(key)), DAILY_LEGS, rule);
  if (first.length === 0) return null;
  const legs = choose(soon.filter((m) => !m.at.startsWith(key)), DAILY_LEGS, rule, first);
  return { kind: "daily", key, legs: inOrder(legs) };
}

/** Up to six steady legs from the rest of the week. */
export function weeklySlip(matches: Match[], now: number): Slip | null {
  const soon = matches.filter((m) => Date.parse(m.at) > now && Date.parse(m.at) < mondayOf(now) + 7 * DAY);
  const legs = choose(soon, WEEKLY.most, { odds: 1.1, chance: 0.7, steady: true });
  return legs.length >= WEEKLY.least ? { kind: "weekly", key: weekKey(now), legs: inOrder(legs) } : null;
}

export function gradeLeg(market: Market, [h, a]: [number, number]): Result {
  const won: Record<Market, boolean> = { HOME: h > a, AWAY: a > h, DC_1X: h >= a, DC_X2: a >= h, DNB_HOME: h > a, DNB_AWAY: a > h, OVER_1_5: h + a > 1, UNDER_3_5: h + a < 4 };
  if (h === a && (market === "DNB_HOME" || market === "DNB_AWAY")) return "VOID";
  return won[market] ? "WON" : "LOST";
}

/** Fills in what is known by now. */
export function gradeSlip(slip: Slip, scoreOf: (leg: Leg) => [number, number] | undefined, now: number): Slip {
  if (slip.graded) return slip;
  const legs = slip.legs.map((l): Leg => {
    if (l.result) return l;
    const score = scoreOf(l);
    if (score) return { ...l, score, result: gradeLeg(l.market, score) };
    return now - Date.parse(l.at) > VOID_AFTER ? { ...l, result: "VOID" } : l;
  });
  return { ...slip, legs, ...(legs.every((l) => l.result) ? { graded: new Date(now).toISOString() } : {}) };
}

/** Both PitchEdge and we made a slip for 26 December and for that week. */
export const slipId = (s: Slip): string => `${s.kind}:${s.key}${s.announced ? ":pitchedge" : ""}`;

/** One lost leg loses the slip. */
export function verdict({ legs }: Slip): Result {
  return legs.some((l) => l.result === "LOST") ? "LOST" : legs.some((l) => l.result === "WON") ? "WON" : "VOID";
}
