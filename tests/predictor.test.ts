import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PREDICTOR_LEAGUES } from "@/content/predictor";
import { readLeague, update, wasRight, type History } from "@/lib/predictor/league";
import { fitModel, forecast, percentages, type Played } from "@/lib/predictor/model";
import { asText, correctPicks, markOf, oneIn, parseSheet } from "@/lib/predictor/sheet";
import { findTeam, shortName } from "@/lib/predictor/teams";

const read = (slug: string) => JSON.parse(readFileSync(`public/results/${slug}.json`, "utf8")) as History;
const files = PREDICTOR_LEAGUES.map((l) => ({ ...l, history: read(l.slug) }));
const pl = files[0].history;
const AT = "2026-12-26";
const number = (name: string) => pl.teams.indexOf(name);

describe("model", () => {
  const league = readLeague(pl, AT)!;
  it("gives chances that add up to 1, for every league and planned match", () => {
    for (const { history, slug } of files) {
      const l = readLeague(history, AT)!;
      expect(l.plan.length, slug).toBeGreaterThan(0);
      for (const m of l.plan) {
        const f = forecast(l.model, m.home, m.away);
        if (!f) continue;
        expect(f.home + f.draw + f.away, slug).toBeCloseTo(1, 6);
        expect(Math.min(f.home, f.draw, f.away)).toBeGreaterThan(0);
        const p = percentages(f);
        expect(p.home + p.draw + p.away).toBe(100);
      }
    }
  });
  it("prefers the better team, and the same team at home", () => {
    const strong = forecast(league.model, number("Arsenal FC"), number("Burnley FC"))!;
    expect(strong.home).toBeGreaterThan(0.6);
    expect(forecast(league.model, number("Burnley FC"), number("Arsenal FC"))!.away).toBeLessThan(strong.home);
    expect(strong.goals[0]).toBeGreaterThan(strong.goals[1]);
  });
  it("never looks at results from the day itself or later", () => {
    const played: Played[] = pl.played.map(([day, home, away, h, a]) => ({ day, home, away, score: [h, a] }));
    const day = "2026-01-10";
    expect(fitModel(played, day)).toEqual(fitModel(played.filter((m) => m.day < day), day));
  });
  it("says nothing about unknown teams or with too few results", () => {
    expect(forecast(league.model, 0, 999)).toBeNull();
    expect(fitModel([], AT)).toBeNull();
    expect(readLeague({ ...pl, played: pl.played.slice(0, 20) }, AT)).toBeNull();
  });
});

describe("league", () => {
  it("takes newer results and times from the Worker", () => {
    const next = update(pl, {
      matches: [
        { at: "2026-12-20T15:00:00Z", timed: true, home: "Arsenal FC", away: "Chelsea FC", score: [3, 0] },
        { at: "2026-12-27T14:00:00Z", timed: true, home: "Coventry City", away: "Chelsea FC" },
        { at: "2027-05-30T00:00:00Z", timed: false, home: "Fulham FC", away: "Newtown FC" },
      ],
    });
    const league = readLeague(next, AT)!;
    expect(league.until).toBe("2026-12-20");
    expect(league.teams).toHaveLength(pl.teams.length + 1);
    expect(league.plan.map((m) => m.when)).toEqual(["2026-12-27T14:00:00Z", "2027-05-30"]);
    expect(league.plan[0].home).toBe(number("Coventry City FC"));
    expect(league.form[number("Arsenal FC")].at(-1)).toBe("W");
    expect(league.checked[0]).toMatchObject({ day: "2026-12-20", score: [3, 0] });
    expect(league.checked.some(wasRight)).toBe(true);
    expect(update(pl, { matches: [] })).toBe(pl);
  });
  it("does not count a match twice when a result was already known", () => {
    const [day, h, a, x, y] = pl.played.at(-1)!;
    const next = update(pl, { matches: [{ at: `${day}T15:00:00Z`, timed: true, home: pl.teams[h], away: pl.teams[a], score: [x, y] }] });
    expect(next.played).toHaveLength(pl.played.length);
  });
});

describe("teams", () => {
  it("have a short name of their own that is understood again", () => {
    for (const { history, slug } of files) {
      expect(new Set(history.teams.map(shortName)).size, slug).toBe(history.teams.length);
      for (const t of history.teams) expect(findTeam(shortName(t), history.teams), t).toBe(t);
    }
  });
  it("are found by the names people use", () => {
    const all = (slug: string) => files.find((f) => f.slug === slug)!.history.teams;
    for (const [slug, typed, name] of [
      ["premier-league", "Man Utd", "Manchester United FC"], ["premier-league", "Spurs", "Tottenham Hotspur FC"], ["premier-league", "Nottm Forest", "Nottingham Forest FC"],
      ["championship", "Sheffield Utd", "Sheffield United FC"], ["laliga", "Atletico Madrid", "Club Atlético de Madrid"], ["laliga", "Ath Bilbao", "Athletic Club"],
      ["laliga", "Racing", "Real Racing Club de Santander"], ["bundesliga", "Bayern Munich", "FC Bayern München"], ["bundesliga", "Koln", "1. FC Köln"], ["bundesliga", "FC Köln", "1. FC Köln"],
      ["serie-a", "Inter", "FC Internazionale Milano"], ["serie-a", "AC Milan", "AC Milan"], ["ligue-1", "PSG", "Paris Saint-Germain FC"], ["liga-portugal", "Sporting", "Sporting Clube de Portugal"],
    ]) expect(findTeam(typed, all(slug)), typed).toBe(name);
    expect(findTeam("Manchester", all("premier-league"))).toBeUndefined();
    expect(findTeam("Real", all("laliga"))).toBeUndefined();
    expect(findTeam("Gor Mahia", all("premier-league"))).toBeUndefined();
  });
});

describe("jackpot sheet", () => {
  it("reads lines as people paste them", () => {
    expect(parseSheet("1. Arsenal vs Chelsea 1.95 3.40 4.10\n\n2) Inter - Milan\nLyon\tNice\n1. FC Köln v Mainz\nParis Saint-Germain x Lens\nnonsense").map((l) => l.teams)).toEqual([
      ["Arsenal", "Chelsea"], ["Inter", "Milan"], ["Lyon", "Nice"], ["FC Köln", "Mainz"], ["Paris Saint-Germain", "Lens"], null,
    ]);
  });
  it("works out the chance of getting them all", () => {
    const d = correctPicks([0.5, 0.5, 0.2]);
    expect(d.reduce((a, b) => a + b)).toBeCloseTo(1);
    expect(d[3]).toBeCloseTo(0.05);
    expect(d[0]).toBeCloseTo(0.2);
    expect(oneIn(0.05)).toBe("1 in 20");
    expect(oneIn(1 / 12345)).toBe("1 in 12,000");
    expect(oneIn(0.5)).toBe("50%");
  });
  it("marks bankers and draws, and copies as text", () => {
    const f = { home: 0.62, draw: 0.2, away: 0.18, goals: [2, 1] as [number, number], over25: 0.5, bothScore: 0.5, scores: [] };
    expect(markOf(f)).toBe("Banker");
    expect(markOf({ ...f, home: 0.4, draw: 0.3, away: 0.3 })).toBe("Draw risk");
    expect(asText([{ home: "A", away: "B", forecast: f }])).toBe("1. A v B: 1 (1 62%, X 20%, 2 18%)");
  });
});
