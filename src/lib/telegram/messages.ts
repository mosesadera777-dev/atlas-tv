import { shortName } from "../predictor/teams.ts";
import { dayKey, verdict, weekKey, type Leg, type Market, type Result, type Slip } from "./slips.ts";

/** Forecasts made before kick-off and what came of them, per week. */
export interface Tally {
  matches: number;
  right: number;
  /** Sum of the log-loss of our chances, and of the same 45/27/28 for every match. */
  loss: number;
  naive: number;
}
export interface Pick {
  league: string;
  home: string;
  away: string;
  at: string;
  /** The favourite and its chance. */
  pick: string;
  chance: number;
}
/** What the bot answers from. The job prepares it, the Worker sends it. */
export interface Board {
  slips: Slip[];
  picks: Pick[];
  weeks: Record<string, Tally>;
  since?: string;
  waiting: number;
}

export const COMMANDS = [
  { command: "today", description: "Today’s five-match slip" },
  { command: "weekly", description: "This week’s slip" },
  { command: "next", description: "Strongest favourites in the next 48 hours" },
  { command: "record", description: "How the forecasts have done" },
  { command: "help", description: "What this bot can do" },
];
/** The slip of today or of this week. Ours before PitchEdge's. */
export function findSlip(slips: Slip[], kind: Slip["kind"], now: number): Slip | undefined {
  const key = kind === "daily" ? dayKey(now) : weekKey(now);
  const fits = slips.filter((s) => s.kind === kind && s.key === key);
  return fits.find((s) => !s.announced) ?? fits[0];
}
const SMALL_PRINT = "<i>Estimates from past scores, not betting advice. 18+.</i>";
const SHOWN = 5;
const HOUR = 3600_000;

export const escapeHtml = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const pct = (v: number) => `${Math.round(v * 100)}%`;
const day = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const when = (at: string) => `${day(Date.parse(at))}, ${at.slice(11, 16)} UTC`;
const versus = (m: { home: string; away: string }) => `${escapeHtml(shortName(m.home))} v ${escapeHtml(shortName(m.away))}`;

/** The pick in words. */
export function say({ market, ...leg }: Leg): string {
  const [h, a] = [shortName(leg.home), shortName(leg.away)];
  const words: Record<Market, string> = {
    HOME: `${h} to win`, AWAY: `${a} to win`, DC_1X: `${h} or draw`, DC_X2: `${a} or draw`,
    DNB_HOME: `${h}, draw no bet`, DNB_AWAY: `${a}, draw no bet`, OVER_1_5: "Over 1.5 goals", UNDER_3_5: "Under 3.5 goals",
  };
  return words[market];
}
export const title = (s: Slip) => (s.kind === "daily" ? `Daily Top ${s.legs.length}` : "Weekly slip");

export function slipMessage(slip: Slip, site: string): string {
  const all = slip.legs.reduce((p, l) => p * l.chance, 1);
  const odds = slip.legs.reduce((p, l) => p * l.odds, 1);
  return [
    `<b>${title(slip)}</b> · ${slip.kind === "daily" ? day(Date.parse(slip.key)) : `week ${Number(slip.key.slice(-2))}`}`,
    "",
    ...slip.legs.flatMap((l, i) => [`${i + 1}. <b>${versus(l)}</b> (${escapeHtml(l.league)}, ${when(l.at)})`, `    ${escapeHtml(say(l))} · ${pct(l.chance)} · fair odds ${l.odds.toFixed(2)}`]),
    "",
    `All of them together: ${pct(all)} · fair odds ${odds.toFixed(2)}`,
    `More: ${site}/predictor/slips`,
    SMALL_PRINT,
  ].join("\n");
}

const ICON: Record<Result, string> = { WON: "✅", LOST: "❌", VOID: "➖" };
export function resultMessage(slip: Slip): string {
  const count = (r: Result) => slip.legs.filter((l) => l.result === r).length;
  const v = verdict(slip);
  const none = count("VOID");
  return [
    `<b>${ICON[v]} ${title(slip)} ${{ WON: "won", LOST: "lost", VOID: "void" }[v]}</b> (${slip.key})`,
    `${count("WON")} of ${slip.legs.length - none} right${none ? `, ${none} void` : ""}`,
    "",
    ...slip.legs.map((l) => `${ICON[l.result!]} ${versus(l)}${l.score ? ` ${l.score.join(":")}` : ""} · ${escapeHtml(say(l))}`),
    "",
    SMALL_PRINT,
  ].join("\n");
}

/** All weeks together. */
export const total = (weeks: Board["weeks"]): Tally =>
  Object.values(weeks).reduce((s, t) => ({ matches: s.matches + t.matches, right: s.right + t.right, loss: s.loss + t.loss, naive: s.naive + t.naive }), { matches: 0, right: 0, loss: 0, naive: 0 });
const compare = (t: Tally) => `Log-loss ${(t.loss / t.matches).toFixed(3)}, against ${(t.naive / t.matches).toFixed(3)} for a plain guess (lower is better)`;

/** Null when the week had nothing to report. `monday` starts the week. */
export function reviewMessage(monday: number, { slips, weeks }: { slips: Slip[]; weeks: Board["weeks"] }, site: string): string | null {
  const key = weekKey(monday);
  const tally = weeks[key];
  const end = monday + 7 * 24 * HOUR;
  const daily = slips.filter((s) => s.kind === "daily" && s.graded && Date.parse(s.key) >= monday && Date.parse(s.key) < end);
  const weeklies = slips.filter((s) => s.kind === "weekly" && s.key === key);
  // PitchEdge had reviewed its own weeks.
  if (!tally && [...daily, ...weeklies].every((x) => x.announced === "all")) return null;
  const legs = daily.flatMap((s) => s.legs).filter((l) => l.result !== "VOID");
  return [
    `<b>Week ${Number(key.slice(-2))} in review</b> (${day(monday)} to ${day(end - 1)})`,
    "",
    ...(tally ? [`<b>Forecasts:</b> ${tally.matches} matches, the favourite won ${pct(tally.right / tally.matches)}`, compare(tally)] : []),
    ...(daily.length > 0 ? [`<b>Daily slips:</b> ${daily.filter((s) => verdict(s) === "WON").length} of ${daily.length} won, ${legs.filter((l) => l.result === "WON").length} of ${legs.length} picks right`] : []),
    ...weeklies.map((s) => `<b>Weekly slip${s.announced ? " (PitchEdge)" : ""}:</b> ${s.graded ? { WON: "won", LOST: "lost", VOID: "void" }[verdict(s)] : "still open"}`),
    "",
    `Every slip, won or lost: ${site}/predictor/slips`,
    SMALL_PRINT,
  ].join("\n");
}

function next(board: Board, now: number, site: string): string {
  const picks = board.picks
    .filter((p) => Date.parse(p.at) > now && Date.parse(p.at) <= now + 48 * HOUR)
    .sort((a, b) => b.chance - a.chance)
    .slice(0, SHOWN);
  if (picks.length === 0) return `No strong favourites in the next 48 hours.\nAll matches: ${site}/predictor`;
  return ["<b>Strongest favourites, next 48 hours</b>", "", ...picks.flatMap((p) => [`<b>${versus(p)}</b> (${escapeHtml(p.league)}, ${when(p.at)})`, `    ${escapeHtml(shortName(p.pick))} to win · ${pct(p.chance)}`]), "", `All matches: ${site}/predictor`, SMALL_PRINT].join("\n");
}

function record(board: Board, site: string): string {
  const all = total(board.weeks);
  const more = `Every slip, won or lost: ${site}/predictor/slips`;
  if (all.matches === 0) return `No forecast has been checked yet. ${board.waiting} are waiting for their match to end.\n${more}`;
  const slips = board.slips.filter((s) => s.graded);
  return [
    "<b>Track record</b>",
    `Every forecast since ${day(Date.parse(board.since!))}, made before kick-off`,
    "",
    `${all.matches} matches, the favourite won ${pct(all.right / all.matches)}`,
    compare(all),
    ...(slips.length > 0 ? [`Slips of the last two months: ${slips.filter((s) => verdict(s) === "WON").length} of ${slips.length} won`] : []),
    "",
    more,
  ].join("\n");
}

const help = (site: string) => ["<b>Atlas TV</b> · football predictions", "", ...COMMANDS.map((c) => `/${c.command} · ${c.description}`), "", `Everything else: ${site}/predictor`, SMALL_PRINT].join("\n");

/** Null when the bot should keep quiet: talk in a group, or a command for another bot. */
export function answer(text: string, isPrivate: boolean, bot: string | undefined, board: Board | undefined, now: number, site: string): string | null {
  const m = /^\/(\w{1,32})(?:@(\w{3,64}))?(?:\s|$)/.exec(text.trim());
  if (!m) return isPrivate ? "Send /help to see what I can do." : null;
  if (m[2] && m[2].toLowerCase() !== bot?.toLowerCase()) return null;
  const command = m[1].toLowerCase();
  if (command === "start" || command === "help") return help(site);
  if (!COMMANDS.some((c) => c.command === command)) return isPrivate ? "I do not know that one. Send /help for the list." : null;
  if (!board) return `The first forecasts are not in yet. Until then: ${site}/predictor`;
  if (command === "next") return next(board, now, site);
  if (command === "record") return record(board, site);
  const kind = command === "today" ? "daily" : "weekly";
  const slip = findSlip(board.slips, kind, now);
  if (slip) return slipMessage(slip, site);
  return kind === "daily"
    ? `No slip for today yet. It comes in the morning (about 7:30 UTC) when there are enough matches.\nAll matches: ${site}/predictor`
    : `No slip this week yet: too few matches are safe enough.\nAll matches: ${site}/predictor`;
}
