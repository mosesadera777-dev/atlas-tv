import { CLUB_NAMES } from "../content/club-names.ts";
import { CLUBS, type Club } from "../content/clubs.ts";
import { isMatch } from "./feed.ts";

/** The big leagues, in the order in which people look for them. Their codes at football-data.org are in leagues.ts. */
export const BIG = ["premier-league", "laliga", "serie-a", "bundesliga", "ligue-1", "uefa", "efl"] as const;
export type Big = (typeof BIG)[number];
export const isBig = (slug: string): slug is Big => (BIG as readonly string[]).includes(slug);
/** What fits on a button. */
export const BIG_NAMES: Record<Big, string> = { "premier-league": "Premier League", laliga: "LALIGA", "serie-a": "Serie A", bundesliga: "Bundesliga", "ligue-1": "Ligue 1", uefa: "Champions League", efl: "Championship" };

export type State = "planned" | "live" | "break" | "over" | "off";
export interface Team {
  name: string;
  short: string;
}
/** A match as the server keeps it. */
export interface Game {
  id: number;
  league: Big;
  at: string;
  /** False while the league has not fixed the hour. */
  timed: boolean;
  state: State;
  home: Team;
  away: Team;
  score?: [number, number];
}
/** Something to watch, for a visitor in one country. */
export interface Clip {
  id: string;
  title: string;
  /** Whose channel it is on. */
  by: string;
  starts?: string;
}
export interface MatchCard {
  id: number;
  league: Big;
  at: string;
  timed: boolean;
  state: State;
  home: string;
  away: string;
  score?: [number, number];
  live?: Clip;
  next?: Clip;
  whole?: Clip;
  highlights?: Clip;
  /** Where else a broadcaster shows it live and free. No countries: nearly everywhere. */
  free?: { by: string; countries: string[] }[];
}
export interface FootballData {
  at: string;
  matches: MatchCard[];
}

const known = new Map(Object.values(CLUBS).flat().map((c) => [c.name, c]));
export const clubOf = (name: string): Club | undefined => known.get(name);

/** Titles and names without accents, capitals and signs. */
export const plain = (s: string): string =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/ø/g, "o")
    .replace(/ß/g, "ss")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
/** "Wrexham AFC" is "wrexham". Only for clubs that are not in our list. */
const bare = (name: string) => plain(name).replace(/\b(a?fc|cf|sc|fk|sk|bk|ac|nk|if|cp|psv|club|\d{4})\b/g, " ").replace(/\s+/g, " ").trim();
export function namesOf(team: Team): string[] {
  const club = known.get(team.name);
  // Arabic writes "and" onto the next word.
  const abroad = (CLUB_NAMES[team.name] ?? []).map(plain).flatMap((n) => (/\p{Script=Arabic}/u.test(n) ? [n, `و${n}`] : [n]));
  return [...new Set([plain(team.name), plain(team.short), ...(club ? [plain(club.short), ...(club.also ?? [])] : [bare(team.name)]), ...abroad])].filter((n) => n.length > 1);
}

/** Finds the clubs in a title. Longer names go first, so that "Inter Milan" is not taken for Milan. */
export function clubReader(teams: Team[]): (title: string) => Set<string> {
  const all = new Map([...[...known.values()].map((c): Team => c), ...teams].map((t) => [t.name, t]));
  const names = [...all.values()].flatMap((t) => namesOf(t).map((n) => [n, t.name] as const)).sort((a, b) => b[0].length - a[0].length);
  return (title) => {
    let text = ` ${plain(title)} `;
    const found = new Set<string>();
    for (const [n, club] of names)
      if (text.includes(` ${n} `)) {
        found.add(club);
        text = text.replaceAll(` ${n} `, " | ");
      }
    return found;
  };
}

/** Teams of women, young people and reserves have the same names, and old matches come back as memories. */
const OTHERS =
  /(^|[^\p{L}\p{N}])(wom[ae]n\p{L}*|ladies|femenin[oa]|f[eé]minin\p{L}*|femminile|f[eé]minas|frauen\p{L}*|reina|u?w[cs]l|arkema|liga f|primavera|under[ -]?\d\d|u[ -]?(1\d|2[0-3])s?|youth|juvenil|academy|jugend|pl2|uyl|futuro|fabril|cantera|rfef|legends?|retro|rewind|classics?|throwback|archives?|through the years|e-?sports|efootball|futsal|nextgen|coppa italia|copa del rey|coupe de france|carabao|fa cup|dfb.?pokal|super ?cup|supercopp?a|conference league|europa league)(?![\p{L}\p{N}])/iu;
const TALK =
  /(^|[^\p{L}])(press|pressekonferenz|pk|prensa|conf[eé]rence de presse|point presse|r[eé]actions?|reacts?|post.?match|pos.?t?.?partido|pre.?match|preview|previa|p[oó]s.?jogo|vor dem spiel|inside|behind|tunnel|access|pitchside|vlog|predict\p{L}*|fpl|podcast|training|build.?up|watch ?(along|party)|sem imagens|every touch|every angle|ref ?cam|comparecencia|declaraciones|press room)(?!\p{L})/iu;
const PEOPLE = /(^|[^\p{L}])(interviews?|entrevista|stimmen|intervista|post ?game|analys\p{L}*)(?!\p{L})/iu;
const REPORT =
  /(^|[^\p{L}])(highlights?|hl|resumen|r[eé]sum[eé]?s?|resumo|melhores momentos|sintesi|zusammenfassung|alle tore|all goals|tous les buts|mini.?match|recap|обзор|özet\p{L}*|golovi sa \p{L}+)(?!\p{L})|ハイライト|하이라이트|ملخص/iu;
const WHOLE = /\bfull (match|replay|game)\b|\bjogo completo\b|\bpartido completo\b|\bmatch (complet|int[eé]gral)\b|\bpartita (intera|completa)\b|\bganzes spiel\b/i;

/** The scores in a title. "26/27" and "2026-27" are none, and neither is "26-27". */
export const scoresIn = (title: string): [number, number][] =>
  [...title.matchAll(/(?<![\d/.-])(\d{1,2})\s*(?:-|–|—|:|x|vs\.?)\s*(\d{1,2})(?![\d/.-])/gi)].map((m): [number, number] => [Number(m[1]), Number(m[2])]).filter(([a, b]) => a < 15 && b < 15);

export type Guess = "highlights" | "whole" | "cast";
interface Seen {
  title: string;
  at: string;
  list: "videos" | "live";
  /** The club whose channel it is. Its own name is often missing or shortened there. */
  club?: string;
}
const HOUR = 3600_000;
const DAY = 24 * HOUR;
/** For how long after a match videos of it are looked for. */
export const LOOK_BACK = 10 * DAY;

/** Which match a video shows, and what it seems to be. Both clubs have to be named, and a score in the title has to be right. */
export function readVideo(v: Seen, games: Game[], clubsIn: (title: string) => Set<string>): { game: Game; guess: Guess } | null {
  if (OTHERS.test(v.title)) return null;
  const whole = WHOLE.test(v.title) && !REPORT.test(v.title);
  const cast = v.list === "live" && !whole && isMatch(v.title, "live");
  const found = clubsIn(v.title);
  const posted = Date.parse(v.at);
  const pairs = games.filter((g) => {
    const both = found.has(g.home.name) && found.has(g.away.name);
    if (v.club ? !(v.club === g.home.name && found.has(g.away.name)) && !(v.club === g.away.name && found.has(g.home.name)) : !both || found.size > 2) return false;
    const after = posted - Date.parse(g.at);
    // A planned broadcast may be put up days before, a broadcast begins before the match, and a report comes after it.
    return cast ? after > -LOOK_BACK && after < 3 * HOUR : after > (v.list === "live" ? -4 * HOUR : 1.4 * HOUR) && after < LOOK_BACK;
  });
  if (pairs.length === 0) return null;
  const game = pairs.reduce((a, b) => (Math.abs(posted - Date.parse(a.at)) <= Math.abs(posted - Date.parse(b.at)) ? a : b));
  if (cast) return { game, guess: "cast" };
  if (TALK.test(v.title)) return null;
  const scores = scoresIn(v.title);
  const right = game.score && scores.some(([a, b]) => (a === game.score![0] && b === game.score![1]) || (b === game.score![0] && a === game.score![1]));
  if (scores.length > 0 && game.score && !right) return null;
  if (whole) return { game, guess: "whole" };
  if (REPORT.test(v.title)) return { game, guess: "highlights" };
  // "OL - OM : l'OL s'incline (1-2)" is a report too, "Edin Terzić | Athletic 2-1 Betis" is not.
  const start = ` ${plain(v.title)}`;
  const named = [...namesOf(game.home), ...namesOf(game.away)].some((n) => start.startsWith(` ${n} `));
  return v.club && right && named && !PEOPLE.test(v.title) ? { game, guess: "highlights" } : null;
}

/** From a few minutes before the start until the end of a long match. */
export const isOn = (g: { at: string; state: State; timed: boolean }, now: number): boolean =>
  g.state === "live" || g.state === "break" || (g.state === "planned" && g.timed && now > Date.parse(g.at) - 5 * 60_000 && now < Date.parse(g.at) + 2.5 * HOUR);
