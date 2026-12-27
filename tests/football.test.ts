import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CLUBS } from "@/content/clubs";
import channelData from "@/data/channels.json";
import { MATCH_RADIO } from "@/content/match-radio";
import { FREE_RIGHTS, FREE_RIGHTS_AT } from "@/content/free-rights";
import { LEAGUES, getLeague } from "@/content/leagues";
import { getCountry } from "@/lib/countries";
import { CLUB_NAMES } from "@/content/club-names";
import { BIG, clubReader, isOn, readVideo, scoresIn, type Game } from "@/lib/football";
import type { Channel } from "@/lib/channel-rules";
import { fileUnder, parseFeed } from "@/lib/feed";
import { fixturesOf } from "@/lib/tv";
import worker, { FootballMemory } from "../worker/index";
import { cardOf, dueSources, settle, type Memory } from "../worker/football";

const CHANNELS = channelData.channels as Channel[];
const team = (name: string) => ({ name, short: Object.values(CLUBS).flat().find((c) => c.name === name)?.short ?? name });
const game = (id: number, league: Game["league"], home: string, away: string, at: string, score?: [number, number]): Game => ({ id, league, at, timed: true, state: score ? "over" : "planned", home: team(home), away: team(away), ...(score && { score }) });
const GAMES = [
  game(1, "premier-league", "Hull City AFC", "Liverpool FC", "2026-12-26T15:00:00Z", [1, 1]),
  game(2, "premier-league", "Fulham FC", "Brighton & Hove Albion FC", "2026-12-26T15:00:00Z", [0, 4]),
  game(3, "serie-a", "AC Milan", "Como 1907", "2026-12-19T17:00:00Z", [1, 1]),
  game(4, "serie-a", "US Lecce", "FC Internazionale Milano", "2026-12-18T19:45:00Z", [1, 5]),
  game(5, "ligue-1", "Olympique Lyonnais", "Olympique de Marseille", "2026-12-20T19:45:00Z", [1, 2]),
  game(6, "premier-league", "Ipswich Town FC", "Brentford FC", "2026-12-26T15:00:00Z", [0, 0]),
  game(7, "laliga", "Athletic Club", "Real Betis Balompié", "2026-12-21T20:00:00Z", [2, 1]),
  game(8, "premier-league", "Arsenal FC", "Chelsea FC", "2026-12-30T20:00:00Z"),
  game(9, "efl", "Wrexham AFC", "Bolton Wanderers FC", "2026-12-29T19:45:00Z"),
];
const clubsIn = clubReader(GAMES.flatMap((g) => [g.home, g.away]));
const read = (title: string, club?: string, list: "videos" | "live" = "videos", at = "2026-12-27T12:00:00Z") => {
  const hit = readVideo({ title, at, list, club }, GAMES, clubsIn);
  return hit && `${hit.game.id} ${hit.guess}`;
};

describe("the clubs", () => {
  it("are those of the season plan, each once and with a channel of its own", () => {
    for (const [slug, clubs] of Object.entries(CLUBS)) {
      const names = new Set(clubs.map((c) => c.name));
      expect(names.size).toBe(clubs.length);
      for (const f of fixturesOf(slug)) for (const n of [f.home, f.away]) expect(names, n).toContain(n);
    }
    const channels = Object.values(CLUBS).flat().flatMap((c) => c.channel ?? []);
    expect(channels.length).toBeGreaterThan(90);
    expect(new Set([...channels, ...LEAGUES.map((l) => l.channel)]).size).toBe(channels.length + LEAGUES.length);
    for (const c of channels) expect(c).toMatch(/^UC[\w-]{22}$/);
  });
  it("write their other names as titles are read", () => {
    const seen = new Map<string, string>();
    for (const c of Object.values(CLUBS).flat())
      for (const n of c.also ?? []) {
        expect(n).toMatch(/^[a-z0-9 ]+$/);
        expect(seen.get(n), n).toBeUndefined();
        seen.set(n, c.name);
      }
  });
});

describe("the names in other scripts", () => {
  it("belong to clubs that we know, each to one", () => {
    const known = new Set(Object.values(CLUBS).flat().map((c) => c.name));
    for (const name of Object.keys(CLUB_NAMES)) expect(known, name).toContain(name);
    const all = Object.values(CLUB_NAMES).flat();
    expect(new Set(all).size).toBe(all.length);
    for (const c of CLUBS["premier-league"]) for (const script of [/\p{Script=Arabic}/u, /\p{Script=Katakana}/u, /\p{Script=Hangul}/u]) expect(CLUB_NAMES[c.name].some((n) => script.test(n)), c.name).toBe(true);
  });
});

describe("which match a video shows (real titles)", () => {
  it("reads highlights in many languages", () => {
    expect(read("Highlights: Liverpool 1-1 Hull | Mac Allister scores in Premier League draw", "Liverpool FC")).toBe("1 highlights");
    expect(read("Controversial Hull equaliser denies Reds win 😮 | Hull 1-1 Liverpool | Premier League Highlights")).toBe("1 highlights");
    expect(read("Lecce-Inter 1-5 | HL Serie A Enilive 2026/27", "US Lecce")).toBe("4 highlights");
    expect(read("Barella trifft doppelt: US Lecce - Inter Mailand | 16. Spieltag | Serie A | DAZN Highlight")).toBe("4 highlights");
    expect(read("RESUMEN | Athletic Club 2-1 Real Betis | LaLiga 2026/27 J17", "Athletic Club")).toBe("7 highlights");
    expect(read("OL - OM : Malgré une fin de match disputée, l’OL s’incline face à l’OM au Groupama Stadium (1-2)", "Olympique Lyonnais")).toBe("5 highlights");
  });
  it("knows the club from its own channel", () => {
    expect(read("HIGHLIGHTS | TOWN 0 BRENTFORD 0", "Ipswich Town FC")).toBe("6 highlights");
    expect(read("HIGHLIGHTS | TOWN 0 BRENTFORD 0")).toBeNull();
  });
  it("tells whole matches and broadcasts apart", () => {
    expect(read("HULL CITY 1-1 LIVERPOOL | JOGO COMPLETO | BOXING DAY | PREMIER LEAGUE 2026/27", undefined, "live", "2026-12-26T14:50:00Z")).toBe("1 whole");
    expect(read("50° GOL in rossonero per PULISIC! 🇺🇸 | Milan-Como 1-1 | Full Match", "AC Milan")).toBe("3 whole");
    expect(read("LIVE | Wrexham vs Bolton Wanderers | Championship | SportyTV", undefined, "live")).toBe("9 cast");
    expect(read("WATCHPARTY: ARSENAL X CHELSEA (SEM IMAGENS)", undefined, "live")).toBeNull();
  });
  it("reads other scripts (real titles)", () => {
    expect(read("ملخص مباراة هال سيتي وليفربول | الدوري الانجليزي الممتاز - الجولة 17")).toBe("1 highlights");
    expect(read("ملخص مباراة فولهام وبرايتون آند هوف ألبيون | الدوري الإنجليزي الممتاز - الجولة 17")).toBe("2 highlights");
    expect(read("【ハル v リヴァプール｜ショートハイライト】プレミアリーグ2026/27 第17節")).toBe("1 highlights");
    expect(read("[프리미어리그] 17R 헐 시티 vs 리버풀 2분 하이라이트")).toBe("1 highlights");
    expect(read("[프리미어리그] 17R 헐 시티 vs 리버풀 도미니크 소보슬라이 주요장면")).toBeNull(); // one player's scenes
    expect(read("Hull City - Liverpool | 17. Hafta MAÇ ÖZETİ | Premier League - 2026/27")).toBe("1 highlights");
    expect(read("Hull City - Liverpool 1:1 // golovi sa meča // PREMIJER LIGA 17. kolo // SPORT KLUB")).toBe("1 highlights");
    expect(read("الحصاد | مانشستر سيتي يحسم المواجهة أمام نيوكاسل يونايتد وهال سيتي يفرض التعادل على ليفربول")).toBeNull();
  });
  it("finds the matches that ESPN Brasil announces", () => {
    expect(read("ARSENAL X CHELSEA AO VIVO: JOGO DA PREMIER LEAGUE COM IMAGENS E DE GRAÇA | ESPN", undefined, "live", "2026-12-26T18:39:00Z")).toBe("8 cast");
    expect(read("ARSENAL X CHELSEA: PÓS-JOGO DA PREMIER LEAGUE AO VIVO", undefined, "live", "2026-12-30T22:00:00Z")).toBeNull();
  });
  it("tells the two shows with match footage from watching along without", () => {
    const feed = (title: string) => `<feed><entry><yt:videoId>abcdefghijk</yt:videoId><title>${title}</title><published>2026-11-20T19:00:00+00:00</published></entry></feed>`;
    const filed = (slug: string, title: string) => fileUnder(parseFeed(feed(title), slug, "live"), getLeague(slug)!).filter((v) => v.match).length;
    expect(filed("vardy-party", "Bayern Munich v FC Köln LIVE | Jamie Vardy's Having A Watch Party 📺")).toBe(1);
    expect(filed("overlap-daily", "Bayern Munich vs Werder Bremen Bundesliga LIVE with Match Footage")).toBe(1);
    expect(filed("overlap-daily", "HULL vs LIVERPOOL LIVE Watchalong with Mark Goldbridge")).toBe(0);
    expect(read("HULL vs LIVERPOOL LIVE Watchalong with Mark Goldbridge", undefined, "live", "2026-12-26T17:30:00Z")).toBeNull();
  });
  it("does not fall for talk, other teams, old matches and wrong scores", () => {
    expect(read("Andoni Iraola's post-match press conference | Hull 1-1 Liverpool", "Liverpool FC")).toBeNull();
    expect(read("Edin Terzić | Athletic Club 2-1 Real Betis | LaLiga 2026/27 J17", "Athletic Club")).toBeNull();
    expect(read("HIGHLIGHTS | Fulham U21 v Brighton U21 | PL2")).toBeNull();
    expect(read("Women's Highlights | Hull 1-1 Liverpool")).toBeNull();
    expect(read("Highlights: Liverpool 5-1 Hull City | Suarez hat-trick", "Liverpool FC")).toBeNull();
    expect(read("HIGHLIGHTS | COMO 2 - 1 MILAN | PRIMAVERA 1", "AC Milan")).toBeNull();
    expect(read("Hull v Liverpool | Highlights", undefined, "videos", "2026-12-26T15:30:00Z")).toBeNull(); // the match is still on
    expect(read("Hull, Liverpool, Fulham and Brighton: all goals | Highlights")).toBeNull();
  });
  it("reads scores, and no seasons", () => {
    expect(scoresIn("Fiorentina 1x3 Bologna")).toEqual([[1, 3]]);
    expect(scoresIn("LaLiga 26-27 | J17 | FC Barcelona 3 - 0 Real Sociedad 2026/27 2026-27")).toEqual([[3, 0]]);
  });
});

describe("what YouTube says about a video", () => {
  const now = Date.parse("2026-12-30T19:00:00Z");
  const found = { id: "a", title: "t", by: "LiveModeTV", guess: "cast" as const, shy: true as const };
  const cast = (state: string, times: object, duration = "P0D") => ({ id: "a", snippet: { liveBroadcastContent: state }, status: { embeddable: true }, contentDetails: { duration, regionRestriction: { allowed: ["PT"] } }, liveStreamingDetails: times });
  const g = GAMES[7];
  it("tells what is planned, live and over", () => {
    expect(settle(found, cast("upcoming", { scheduledStartTime: "2026-12-30T19:40:00Z" }), g, now)).toMatchObject({ kind: "next", only: ["PT"], starts: "2026-12-30T19:40:00Z" });
    expect(settle(found, cast("upcoming", { scheduledStartTime: "2027-01-04T19:40:00Z" }), g, now).kind).toBe("no");
    expect(settle(found, cast("live", { actualStartTime: "2026-12-30T19:40:00Z" }), g, now + 3600_000).kind).toBe("live");
    const after = settle(found, cast("none", { actualStartTime: "2026-12-30T19:40:00Z" }), g, now + 4 * 3600_000);
    expect(after.kind).toBeUndefined(); // YouTube is still at work on it
    expect(settle(after, cast("none", { actualStartTime: "2026-12-30T19:40:00Z" }, "PT2H10M5S"), g, now + 6 * 3600_000).kind).toBe("whole");
  });
  it("goes by the length, and leaves out what may not play here", () => {
    const v = (duration: string, embeddable = true) => ({ id: "a", snippet: { liveBroadcastContent: "none" }, status: { embeddable }, contentDetails: { duration } });
    expect(settle({ ...found, guess: "whole" }, v("PT12M"), GAMES[0], now).kind).toBe("highlights");
    expect(settle({ ...found, guess: "whole" }, v("PT1H45M"), GAMES[0], now).kind).toBe("whole");
    expect(settle({ ...found, guess: "highlights" }, v("PT3M", false), GAMES[0], now).kind).toBe("no");
    expect(settle({ ...found, guess: "highlights" }, undefined, GAMES[0], now).kind).toBe("no");
  });
  it("offers each visitor what plays at home, and says where else a match is free", () => {
    const list = [
      { id: "club", title: "Highlights", by: "Hull City", guess: "highlights" as const, kind: "highlights" as const, not: ["US"] },
      { id: "nbc", title: "HIGHLIGHTS", by: "NBC Sports", guess: "highlights" as const, kind: "highlights" as const, only: ["US"] },
      { id: "new", title: "Highlights", by: "Stan Sport Football", guess: "highlights" as const, shy: true as const },
    ];
    expect(cardOf(GAMES[0], list, "US", now).highlights?.id).toBe("nbc");
    expect(cardOf(GAMES[0], list, "KE", now).highlights?.id).toBe("club");
    const live = [{ ...found, kind: "live" as const, only: ["PT", "AO"] }];
    expect(cardOf(g, live, "PT", now).live?.id).toBe("a");
    const kenya = cardOf(g, live, "KE", now);
    expect(kenya.live).toBeUndefined();
    expect(kenya.free).toEqual([{ by: "LiveModeTV", countries: ["AO", "PT"] }]);
    expect(cardOf(GAMES[0], [{ ...found, kind: "whole" as const }], "KE", now).whole?.id).toBe("a");
  });
});

describe("the memory", () => {
  const raw = (id: number, code: string, home: string, away: string, utcDate: string, status: string, score: [number | null, number | null] = [null, null]) => ({ id, utcDate, status, competition: { code }, homeTeam: { name: home, shortName: home }, awayTeam: { name: away, shortName: away }, score: { fullTime: { home: score[0], away: score[1] } } });
  let plan: unknown[] = [];
  let api: unknown = null;
  const calls: string[] = [];
  beforeEach(() => {
    calls.length = 0;
    api = null;
    vi.useFakeTimers({ now: Date.parse("2026-12-26T19:00:00Z"), toFake: ["Date"] });
    plan = [raw(1, "PL", "Hull City AFC", "Liverpool FC", "2026-12-26T15:00:00Z", "FINISHED", [1, 1]), raw(2, "PL", "Newcastle United FC", "Manchester City FC", "2026-12-26T18:00:00Z", "IN_PLAY", [0, 1]), raw(3, "CL", "Real Madrid CF", "FK Bodø/Glimt", "2026-12-27T20:00:00Z", "TIMED"), raw(4, "XX", "A", "B", "2026-12-27T20:00:00Z", "TIMED")];
    vi.stubGlobal("caches", { default: { match: async () => undefined, put: async () => {} } });
    vi.stubGlobal("fetch", async (input: string | URL) => {
      const url = String(input);
      calls.push(url);
      if (url.includes("football-data.org")) return plan.length ? Response.json({ matches: url.includes("dateFrom=2026-12-25") ? plan : [] }) : new Response("", { status: 429 });
      if (url.includes("googleapis.com")) return api ? Response.json(api) : new Response("", { status: 403 });
      const hull = url.includes("UULF8MRV5E-Bi5qWomGjOF0ZQg");
      return new Response(`<feed>${hull ? "<entry><yt:videoId>hhhhhhhhhhh</yt:videoId><title>Late drama! | Hull City 1-1 Liverpool | Premier League Highlights</title><published>2026-12-26T18:00:00Z</published></entry>" : ""}</feed>`);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const make = (env: Record<string, string> = {}) => {
    const kept = new Map<string, unknown>();
    const storage = { get: async (k: string) => structuredClone(kept.get(k)), put: async (k: string, v: unknown) => void kept.set(k, structuredClone(v)), getAlarm: async () => (kept.get("alarm") as number) ?? null, setAlarm: async (t: number) => void kept.set("alarm", t) };
    const own = { FOOTBALL_DATA_KEY: "fd", ...env };
    const memory = new FootballMemory({ storage } as never, own as never);
    const ask = async (country = "KE", all: object = {}) => {
      const FOOTBALL = { idFromName: () => "x", get: () => ({ fetch: (u: string) => memory.fetch(new Request(u)) }) };
      const request = Object.assign(new Request("https://tv.test/api/football"), { cf: { country } });
      return worker.fetch(request as never, { FOOTBALL, ...own, ...all } as never, { waitUntil: () => {} } as never);
    };
    return { kept, memory, ask };
  };
  it("answers the first visitor at once, and then finds the videos by itself", async () => {
    const { kept, memory, ask } = make();
    const first = (await (await ask()).json()) as { matches: { home: string; away: string; state: string; score?: number[]; highlights?: object }[] };
    expect(first.matches.map((m) => `${m.home} ${m.state} ${m.away}`)).toEqual(["Hull City over Liverpool", "Newcastle live Man City", "Real Madrid planned FK Bodø/Glimt"]);
    expect(first.matches[0].highlights).toBeUndefined();
    expect(calls).toHaveLength(1);
    await memory.alarm();
    const next = (await (await ask()).json()) as typeof first;
    expect(next.matches[0].highlights).toMatchObject({ id: "hhhhhhhhhhh", by: "Hull City" });
    expect(next.matches[1].score).toEqual([0, 1]);
    // A match is on: again in a minute.
    expect((kept.get("alarm") as number) - Date.now()).toBe(60_000);
  });
  it("stays below the limits of a free Worker and of football-data.org", async () => {
    const { memory } = make({ YOUTUBE_API_KEY: "yt" });
    for (let i = 0; i < 6; i++) {
      calls.length = 0;
      await memory.alarm();
      expect(calls.length).toBeLessThanOrEqual(45); // 50 requests a run are free
      expect(calls.filter((c) => c.includes("football-data")).length).toBeLessThanOrEqual(2);
      vi.setSystemTime(Date.now() + 60_000);
    }
    expect(calls.some((c) => c.includes("googleapis"))).toBe(false); // refused once, it is left alone for a while
  });
  it("asks YouTube where the videos play", async () => {
    api = { items: [{ id: "hhhhhhhhhhh", snippet: { liveBroadcastContent: "none" }, status: { embeddable: true }, contentDetails: { duration: "PT3M10S", regionRestriction: { blocked: ["KE"] } } }] };
    const { memory, ask } = make({ YOUTUBE_API_KEY: "yt" });
    await memory.alarm();
    const at = async (country: string) => ((await (await ask(country)).json()) as { matches: { highlights?: { id: string } }[] }).matches[0].highlights?.id;
    expect(await at("KE")).toBeUndefined();
    expect(await at("PT")).toBe("hhhhhhhhhhh");
  });
  it("keeps what it knows when a source fails, and takes a moved match along", async () => {
    const { kept, memory, ask } = make();
    await memory.alarm();
    const before = plan;
    plan = [];
    vi.setSystemTime(Date.now() + 120_000);
    await memory.alarm();
    expect((kept.get("football") as Memory).games).toHaveLength(3);
    plan = before.slice(0, 2);
    vi.setSystemTime(Date.now() + 120_000);
    await memory.alarm();
    expect((kept.get("football") as Memory).games).toHaveLength(2);
    expect((await ask()).status).toBe(200);
    expect((await ask("KE", { FOOTBALL_DATA_KEY: "" })).status).toBe(503);
  });
  it("reads the channels of matches without a video first and leaves the others in peace", () => {
    const now = Date.parse("2026-12-26T19:00:00Z");
    const m: Memory = { games: GAMES.slice(0, 1), found: {}, got: {} };
    const names = dueSources(m, now).map((s) => s.name);
    expect(names).toEqual(expect.arrayContaining(["Hull City", "Liverpool", "Premier League"]));
    expect(names).not.toContain("Arsenal");
    // More channels cover the Premier League than are read in one go.
    for (let i = 0; i < 3; i++) for (const s of dueSources(m, now)) m.got[s.id] = now;
    expect(dueSources(m, now + 5 * 60_000)).toEqual([]);
    expect(dueSources(m, now + 21 * 60_000).map((s) => s.name)).toContain("Hull City");
  });
});

describe("where the big leagues are free", () => {
  it("names a source, a country we know and a page of ours that covers the league", () => {
    expect(FREE_RIGHTS_AT).toMatch(/^2026-/);
    for (const r of FREE_RIGHTS) {
      expect(BIG).toContain(r.league);
      expect(r.source).toMatch(/^https:\/\//);
      if (r.link) expect(r.link).toMatch(/^https:\/\//);
      if (r.tv) expect(CHANNELS.find((c) => c.id === r.tv)?.country, r.tv).toBe(r.countries[0]);
      for (const c of r.countries) expect(getCountry(c), c).toBeDefined();
      if (r.here) expect(getLeague(r.here)?.covers).toContain(r.league);
    }
  });
  it("lists nobody twice for a league and country", () => {
    const all = FREE_RIGHTS.flatMap((r) => r.countries.map((c) => `${r.league} ${r.channel} ${c}`));
    expect(all.filter((x, i) => all.indexOf(x) !== i)).toEqual([]);
  });
  it("names radio stations with a source and an encrypted stream", () => {
    expect(new Set(MATCH_RADIO.map((r) => r.id)).size).toBe(MATCH_RADIO.length);
    for (const r of MATCH_RADIO) {
      expect(getCountry(r.country), r.id).toBeDefined();
      for (const l of r.leagues) expect(BIG).toContain(l);
      for (const url of [r.site, r.source, r.stream ?? r.site, ...Object.values(r.proof ?? {})]) expect(url).toMatch(/^https:\/\//);
    }
  });
  it("counts a match as on from the start to the end", () => {
    const g = GAMES[7];
    expect(isOn(g, Date.parse(g.at) - 3600_000)).toBe(false);
    expect(isOn(g, Date.parse(g.at) + 3600_000)).toBe(true);
    expect(isOn({ ...g, state: "over" }, Date.parse(g.at) + 3600_000)).toBe(false);
  });
});
