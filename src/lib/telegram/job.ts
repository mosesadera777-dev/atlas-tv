import type { History, League } from "../predictor/league.ts";
import { favourite, forecast, outcomeOf, type Chances } from "../predictor/model.ts";
import { resultMessage, reviewMessage, slipMessage, type Board, type Pick } from "./messages.ts";
import { dailySlip, dayKey, gradeSlip, mondayOf, weekKey, weeklySlip, type Match, type Slip } from "./slips.ts";

/** What the job keeps between two runs. */
export interface State extends Board {
  /** Forecasts whose match has not been checked yet. */
  open: { home: string; away: string; at: string; chances: Chances }[];
}
export interface Post {
  /** Never posted twice. */
  key: string;
  text: string;
}
export interface Source {
  name: string;
  league: League;
  /** With this season's results. */
  history: History;
}

export const EMPTY: State = { slips: [], picks: [], weeks: {}, waiting: 0, open: [] };
const HOUR = 3600_000;
const DAY = 24 * HOUR;
/** The job runs twice a day. Forecasts are taken for a bit longer, in case a run fails. */
const AHEAD = 40 * HOUR;
/** Every match gets these chances from somebody who knows nothing. */
const NAIVE: Chances = { home: 0.45, draw: 0.27, away: 0.28 };
const STRONG = 0.6;
/** Results are only news for this long. */
const NEWS = 2 * DAY;
const KEEP = 60 * DAY;
const pair = (home: string, away: string) => `${home}|${away}`;

/** Adds slips that the state does not have. */
export function withSlips(state: State, more: Slip[]): State {
  const known = new Set(state.slips.map((s) => s.kind + s.key));
  return { ...state, slips: [...more.filter((s) => !known.has(s.kind + s.key)), ...state.slips] };
}

/** One run: checks what was played, makes new slips and forecasts, and says what to post. */
export function run(old: State, sources: Source[], now: number, site: string): { state: State; posts: Post[] } {
  const scores = new Map<string, [number, number]>();
  const matches: Match[] = [];
  for (const { name, league, history } of sources) {
    for (const [day, h, a, x, y] of history.played) if (day >= history.season) scores.set(pair(history.teams[h], history.teams[a]), [x, y]);
    for (const m of league.plan) {
      const f = m.when.length > 10 ? forecast(league.model, m.home, m.away) : null;
      if (f) matches.push({ league: name, home: league.teams[m.home], away: league.teams[m.away], at: m.when, forecast: f });
    }
  }
  const slips: Slip[] = old.slips.map((s) => gradeSlip(s, (l) => scores.get(pair(l.home, l.away)), now)).filter((s) => now - Date.parse(s.legs[0].at) < KEEP);
  const has = (kind: Slip["kind"], key: string) => slips.some((s) => s.kind === kind && s.key === key);
  const [today, week] = [dayKey(now), weekKey(now)];
  // A slip is made once and never changed.
  const made = [has("daily", today) ? null : dailySlip(matches, now), has("weekly", week) ? null : weeklySlip(matches, now)];
  slips.push(...made.filter((s) => s !== null));

  const weeks = { ...old.weeks };
  let since = old.since;
  const open: State["open"] = [];
  // Until kick-off a forecast is replaced by a newer one.
  for (const m of matches) {
    const t = Date.parse(m.at);
    if (t <= now || t > now + AHEAD) continue;
    const { home, draw, away } = m.forecast;
    open.push({ home: m.home, away: m.away, at: m.at, chances: { home, draw, away } });
  }
  const renewed = new Set(matches.filter((m) => Date.parse(m.at) > now).map((m) => pair(m.home, m.away)));
  for (const f of old.open) {
    const score = scores.get(pair(f.home, f.away));
    if (score) {
      const o = outcomeOf(score);
      const key = weekKey(Date.parse(f.at));
      const t = weeks[key] ?? { matches: 0, right: 0, loss: 0, naive: 0 };
      weeks[key] = { matches: t.matches + 1, right: t.right + Number(favourite(f.chances) === o), loss: t.loss - Math.log(f.chances[o]), naive: t.naive - Math.log(NAIVE[o]) };
      if (!since || f.at < since) since = f.at;
    } else if (!renewed.has(pair(f.home, f.away)) && now - Date.parse(f.at) < 2 * DAY) open.push(f);
  }
  const picks = matches.flatMap(({ forecast: f, ...m }): Pick[] => {
    const side = favourite(f);
    return side !== "draw" && f[side] >= STRONG && Date.parse(m.at) <= now + 3 * DAY ? [{ ...m, pick: m[side], chance: f[side] }] : [];
  });
  const state: State = { slips, picks, weeks, open, waiting: open.length, ...(since ? { since } : {}) };

  const posts: Post[] = slips.filter((s) => s.graded && s.announced !== "all" && now - Date.parse(s.graded) < NEWS).map((s) => ({ key: `result:${s.kind}:${s.key}`, text: resultMessage(s) }));
  const last = mondayOf(now) - 7 * DAY;
  const review = reviewMessage(last, state, site);
  if (review) posts.push({ key: `review:${weekKey(last)}`, text: review });
  for (const s of slips) if (!s.graded && !s.announced && s.key === (s.kind === "daily" ? today : week)) posts.push({ key: `slip:${s.kind}:${s.key}`, text: slipMessage(s, site) });
  return { state, posts };
}
