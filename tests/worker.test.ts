import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FREE_MATCHES } from "@/content/free-matches";
import { STATIONS } from "@/content/stations";
import { getCountry } from "@/lib/countries";
import { MATCHES } from "@/lib/live";
import { playStation, stop, usePlayer } from "@/store/player";
import tubes from "@/data/tubes.json";
import worker from "../worker/index";
import { choose, readShelf, type Shelf } from "../worker/live-now";
import { inTurns } from "../worker/videos";

const entry = (id: string, title: string, at: string) => `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title><published>${at}</published></entry>`;
const LIVEMODE = "rYhacSar0c5Oq_Qdl3SH-g";
const WSL = "nQpt1UxLq00NFULxTDHMww";
const calls: string[] = [];
let api: unknown = null;
let feedsWork = true;
let season: unknown = null;
let dark: unknown = null;
let store: Map<string, Response>;

beforeEach(() => {
  calls.length = 0;
  api = null;
  feedsWork = true;
  season = null;
  dark = null;
  store = new Map();
  vi.stubGlobal("caches", { default: { match: async (r: Request) => store.get(r.url)?.clone(), put: async (r: Request, res: Response) => void store.set(r.url, res) } });
  vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push(url);
    if (url.includes("feeds/videos.xml")) {
      if (!feedsWork) return new Response("", { status: 500 });
      if (url.includes(`UULV${WSL}`)) return new Response(`<feed>${entry("aaaaaaaaaaa", "Arsenal v Chelsea", "2026-12-20T12:00:00Z")}${entry("bbbbbbbbbbb", "Leeds v Everton", "2026-12-19T12:00:00Z")}${entry("ccccccccccc", "Live draw", "2026-12-21T12:00:00Z")}</feed>`);
      if (url.includes("UULV6UL29enLNe4mqwTfAyeNuw")) return new Response(`<feed>${entry("ddddddddddd", "Köln vs. Bremen", "2026-12-22T12:00:00Z")}</feed>`);
      if (url.includes(`UULV${LIVEMODE}`)) return new Response(`<feed>${entry("eeeeeeeeeee", "HULL CITY X LIVERPOOL | PREMIER LEAGUE", "2026-12-19T12:00:00Z")}${entry("fffffffffff", "HULL CITY X LIVERPOOL | PREMIER LEAGUE", "2026-12-19T11:00:00Z")}${entry("ggggggggggg", "SKI X", "2026-12-23T12:00:00Z")}</feed>`);
      return new Response("<feed></feed>");
    }
    if (url.endsWith("/watched/dark.json")) return dark ? Response.json(dark) : new Response("", { status: 404 });
    if (url.includes("googleapis.com")) return api ? Response.json(api) : new Response("", { status: 403 });
    if (url.includes("football-data.org")) {
      expect(new Headers(init?.headers).get("X-Auth-Token")).toBe("fd");
      if (season && url.endsWith("matches")) return season === "busy" ? new Response("", { status: 429 }) : Response.json(season);
      return url.endsWith("standings")
        ? Response.json({ standings: [{ type: "TOTAL", table: [{ position: 1, team: { name: "Arsenal FC", shortName: "Arsenal" }, playedGames: 17, goalDifference: 20, points: 40 }] }] })
        : Response.json({ matches: [{ utcDate: "2026-12-20T15:00:00Z", status: "FINISHED", homeTeam: { name: "A" }, awayTeam: { name: "B" }, score: { fullTime: { home: 0, away: 2 } } }, { utcDate: "2026-12-27T15:00:00Z", status: "TIMED", homeTeam: { name: "C" }, awayTeam: { name: "D" }, score: { fullTime: { home: null, away: null } } }] });
    }
    throw new Error(`unexpected ${url}`);
  });
});
afterEach(() => vi.unstubAllGlobals());

async function get(path: string, env: Record<string, string> = {}, country = "KE") {
  const waiting: Promise<unknown>[] = [];
  const request = Object.assign(new Request(`https://tv.test${path}`), { cf: { country } });
  const res = await worker.fetch(request as never, { ASSETS: { fetch: async () => new Response("page") }, ...env } as never, { waitUntil: (p: Promise<unknown>) => waiting.push(p) } as never);
  await Promise.all(waiting);
  return { status: res.status, headers: res.headers, body: res.headers.get("content-type")?.includes("json") ? await res.json() : null };
}
const ids = (r: { body: unknown }) => (r.body as { videos: { id: string }[] }).videos.map((v) => v.id);

/** Both parts, each on its own as in a browser, with the most requests that one of them needed. */
async function getMatches(env: Record<string, string> = {}, country = "KE") {
  const parts = [];
  let most = 0;
  for (const path of MATCHES) {
    const before = calls.length;
    parts.push(await get(path, env, country));
    most = Math.max(most, calls.length - before);
  }
  const videos = parts.flatMap((p) => (p.body as { videos?: { id: string }[] }).videos ?? []);
  return { ...parts[0], parts, most, body: { checked: parts.some((p) => (p.body as { checked: boolean }).checked), videos } };
}

describe("matches", () => {
  it("lists matches only, newest first, without a key and without limited leagues", async () => {
    const r = await getMatches();
    expect(ids(r)).toEqual(["aaaaaaaaaaa", "bbbbbbbbbbb"]);
    expect(r.body).toMatchObject({ checked: false });
    expect(r.most).toBeLessThanOrEqual(44); // a free Worker may send 50, and the API and the cache need a few
  });
  it("asks YouTube once for everybody", async () => {
    const { parts } = await getMatches();
    const path = MATCHES[parts.findIndex((p) => p.status === 200)];
    const before = calls.length;
    expect((await get(path, {}, "GB")).status).toBe(200);
    expect(calls.length).toBe(before);
  });
  it("with a key: live first, blocked and unembeddable videos out, per country", async () => {
    const item = (id: string, live: string, more = {}) => ({ id, snippet: { liveBroadcastContent: live }, status: { embeddable: true }, contentDetails: {}, ...more });
    api = { items: [item("aaaaaaaaaaa", "none"), item("bbbbbbbbbbb", "live", { contentDetails: { regionRestriction: { blocked: ["US"] } } }), item("ddddddddddd", "none", { contentDetails: { regionRestriction: { allowed: ["DE"] } } })] };
    const env = { YOUTUBE_API_KEY: "secret-key" };
    const kenya = await getMatches(env);
    expect(ids(kenya)).toEqual(["bbbbbbbbbbb", "aaaaaaaaaaa"]);
    expect(kenya.body).toMatchObject({ checked: true, videos: [{ live: true }, { live: false }] });
    expect(ids(await getMatches(env, "US"))).toEqual(["aaaaaaaaaaa"]);
    expect(ids(await getMatches(env, "DE"))).toContain("ddddddddddd");
    expect(kenya.headers.get("cache-control")).toContain("private");
    expect(JSON.stringify(kenya.body)).not.toMatch(/secret-key|allowed|blocked/);
  });
  it("shows a broadcaster's match only where it is open, once, and with its planned start", async () => {
    const soon = new Date(Date.now() + 3600_000).toISOString();
    const late = new Date(Date.now() + 200 * 3600_000).toISOString();
    const pt = { regionRestriction: { allowed: ["PT"] } };
    const up = (id: string, scheduledStartTime: string) => ({ id, snippet: { liveBroadcastContent: "upcoming" }, status: { embeddable: true }, contentDetails: pt, liveStreamingDetails: { scheduledStartTime } });
    api = { items: [up("eeeeeeeeeee", soon), up("fffffffffff", soon), up("aaaaaaaaaaa", late)] };
    const env = { YOUTUBE_API_KEY: "k" };
    const pl = await get("/api/videos/premier-league", env, "PT");
    expect(pl.body).toMatchObject({ checked: true, videos: [{ id: "eeeeeeeeeee", league: "premier-league", by: "livemodetv", starts: soon, live: false }] });
    expect(ids(pl)).toHaveLength(1);
    expect(calls.length).toBeLessThanOrEqual(45);
    expect(ids(await get("/api/videos/premier-league", env, "KE"))).toEqual([]);
    expect(ids(await getMatches(env, "PT"))).toEqual(["eeeeeeeeeee"]);
  });
  it("asks YouTube for the whole schedule of a channel that plans many matches", async () => {
    const starts = new Date(Date.now() + 5 * 24 * 3600_000).toISOString();
    api = { items: [{ id: "hhhhhhhhhhh", snippet: { title: "SANTOS X BAHIA | COPINHA", publishedAt: "2026-12-23T10:00:00Z", resourceId: { videoId: "hhhhhhhhhhh" }, liveBroadcastContent: "upcoming" }, liveStreamingDetails: { scheduledStartTime: starts } }] };
    expect((await get("/api/videos/paulistao", { YOUTUBE_API_KEY: "k" })).body).toMatchObject({ videos: [{ id: "hhhhhhhhhhh", starts, league: "paulistao" }] });
    expect(calls.some((c) => c.includes("playlistItems") && c.includes("UULVaf4uhI8ItLyM_6kZ5I5Zdw"))).toBe(true);
  });
  it("does not call a broadcast live that somebody forgot to end", async () => {
    const on = (id: string, hours: number) => ({ id, snippet: { liveBroadcastContent: "live" }, liveStreamingDetails: { actualStartTime: new Date(Date.now() - hours * 3600_000).toISOString() } });
    api = { items: [on("aaaaaaaaaaa", 9), on("bbbbbbbbbbb", 1)] };
    expect((await getMatches({ YOUTUBE_API_KEY: "k" })).body.videos).toMatchObject([{ id: "bbbbbbbbbbb", live: true }, { id: "aaaaaaaaaaa", live: false }]);
  });
  it("has as many parts as browsers ask for", async () => {
    expect((await get("/api/matches/0")).status).toBe(404);
    expect((await get(`/api/matches/${MATCHES.length + 1}`)).status).toBe(404);
  });
  it("still answers when the key is refused, and says so when YouTube is down", async () => {
    const refused = await getMatches({ YOUTUBE_API_KEY: "wrong" });
    expect(ids(refused)).toEqual(["aaaaaaaaaaa", "bbbbbbbbbbb"]);
    expect(refused.body).toMatchObject({ checked: false });
    store.clear();
    feedsWork = false;
    expect((await getMatches()).status).toBe(503);
    expect(store.size).toBe(0);
  });
});

describe("the rest", () => {
  it("lists every kind of video of one league, and knows only our leagues", async () => {
    expect(ids(await get("/api/videos/womens-super-league"))).toEqual(["ccccccccccc", "aaaaaaaaaaa", "bbbbbbbbbbb"]);
    expect((await get("/api/videos/nothing")).status).toBe(404);
    expect((await get("/api/videos/__proto__")).status).toBe(404);
    expect((await get("/api/other")).status).toBe(404);
  });
  it("has tables only with a key, and results only of finished matches", async () => {
    expect((await get("/api/table/premier-league")).status).toBe(404);
    expect((await get("/api/table/kenya", { FOOTBALL_DATA_KEY: "fd" })).status).toBe(404);
    expect((await get("/api/table/premier-league", { FOOTBALL_DATA_KEY: "fd" })).body).toEqual({
      rows: [{ place: 1, team: "Arsenal", played: 17, difference: 20, points: 40 }],
      results: [{ at: "2026-12-20T15:00:00Z", home: "A", away: "B", score: [0, 2] }],
    });
  });
});

describe("free matches", () => {
  it("are in order, each with a kick-off, a source and a known channel", () => {
    expect(FREE_MATCHES.map((m) => m.at)).toEqual(FREE_MATCHES.map((m) => m.at).sort());
    for (const m of FREE_MATCHES) {
      const name = `${m.home} v ${m.away}`;
      expect(new Date(m.at).toISOString(), name).toBe(m.at.replace("Z", ".000Z"));
      expect(m.source, name).toMatch(/^https:\/\//);
      expect(m.free.length, name).toBeGreaterThan(0);
      for (const f of m.free) {
        expect(getCountry(f.country), name).toBeDefined();
        expect(f.link, name).toMatch(/^https:\/\//);
        if (f.station) expect(STATIONS.map((s) => s.id), name).toContain(f.station);
      }
    }
  });
});

describe("season", () => {
  it("sends results and planned matches, and only with a key", async () => {
    expect((await get("/api/season/premier-league")).status).toBe(404);
    expect((await get("/api/season/nonsense", { FOOTBALL_DATA_KEY: "fd" })).status).toBe(404);
    const { status, body } = await get("/api/season/premier-league", { FOOTBALL_DATA_KEY: "fd" });
    expect(status).toBe(200);
    expect(body).toEqual({
      matches: [
        { at: "2026-12-20T15:00:00Z", timed: true, home: "A", away: "B", score: [0, 2] },
        { at: "2026-12-27T15:00:00Z", timed: true, home: "C", away: "D" },
      ],
    });
  });
  it("believes the time of a near match, but not of a distant one or of midnight", async () => {
    const at = (days: number, time: string) => `${new Date(Date.now() + days * 864e5).toISOString().slice(0, 10)}T${time}:00Z`;
    const plan = [at(3, "19:45"), at(4, "00:00"), at(60, "15:00")].map((utcDate) => ({ utcDate, status: "SCHEDULED", homeTeam: { name: "A" }, awayTeam: { name: "B" }, score: { fullTime: { home: null, away: null } } }));
    season = { matches: plan };
    const { body } = await get("/api/season/championship", { FOOTBALL_DATA_KEY: "fd" });
    expect((body as { matches: { timed: boolean }[] }).matches.map((m) => m.timed)).toEqual([true, false, false]);
  });
  it("gives the last answer when the calls of the minute are used up", async () => {
    const env = { FOOTBALL_DATA_KEY: "fd" };
    const { body } = await get("/api/season/laliga", env);
    for (const k of store.keys()) if (k.endsWith("/season/laliga")) store.delete(k);
    season = "busy";
    expect(await get("/api/season/laliga", env)).toMatchObject({ status: 200, body });
    expect((await get("/api/season/serie-a", env)).status).toBe(503);
  });
});

describe("stations", () => {
  const open = async (country: string) => ((await get("/api/stations", {}, country)).body as { open: string[] }).open;

  it("lists a station only where its broadcaster sends the picture", async () => {
    expect(await open("KE")).toEqual(STATIONS.filter((s) => !s.only).map((s) => s.id));
    expect(await open("ES")).toEqual(expect.arrayContaining(["trt-1", "la-1", "teledeporte", "esport3"]));
    expect(await open("ES")).not.toContain("trt-spor");
    expect(await open("TR")).toContain("trt-spor");
  });
  it("come with the country they are for, and the channels that show no picture these days", async () => {
    dark = ["a.tg", 5, "b.tg"];
    expect((await get("/api/stations", {}, "KE")).body).toMatchObject({ country: "KE", dark: ["a.tg", "b.tg"] });
    store = new Map();
    dark = null;
    expect((await get("/api/stations", {}, "KE")).body).toMatchObject({ dark: [] });
  });
  it("are complete, each on https", () => {
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(STATIONS.length);
    for (const s of STATIONS) {
      expect(getCountry(s.country), s.id).toBeDefined();
      expect(s.url, s.id).toMatch(/^https:\/\//);
    }
  });
  it("open in the player like any channel", () => {
    playStation(STATIONS[0]);
    expect(usePlayer.getState()).toMatchObject({ status: "loading", current: { kind: "channel", url: STATIONS[0].url } });
    stop();
  });
});

describe("the share of each channel", () => {
  it("lets no busy channel push out a quiet one", () => {
    const list = (by: string, n: number) => Array.from({ length: n }, (_, i) => ({ id: `${by}${i}`, title: "", at: "", league: "x", by, match: false }));
    expect(inTurns([list("a", 9), list("b", 1), [], list("c", 2)], 5).map((v) => v.id)).toEqual(["a0", "b0", "c0", "a1", "c1"]);
    expect(inTurns([], 5)).toEqual([]);
  });
});

describe("a station at YouTube", () => {
  const now = Date.parse("2027-01-01T12:00:00Z");
  const shelf = (more: Partial<Shelf> = {}): Shelf => ({ live: [], ended: [], programs: [], ...more });

  it("shows what is live, the broadcast of our list before its others", () => {
    const live = [{ id: "radio", at: "" }, { id: "television", at: "" }];
    expect(choose(shelf({ live }), "KE", "television", now)).toEqual({ video: "television", live: true });
    expect(choose(shelf({ live }), "KE", "ended", now)).toEqual({ video: "radio", live: true });
  });
  it("else its newest broadcasts, and programs when those are old", () => {
    const ended = [{ id: "a", at: "2026-12-31T20:00:00Z" }, { id: "b", at: "2026-12-30T20:00:00Z" }, { id: "c", at: "2026-10-01T20:00:00Z" }];
    const programs = [{ id: "p", at: "2026-12-29T09:00:00Z" }];
    expect(choose(shelf({ ended, programs }), "KE", "", now)).toEqual({ video: "a", live: false, ended: "2026-12-31T20:00:00Z", more: ["b"] });
    expect(choose(shelf({ ended: ended.slice(2), programs }), "KE", "", now)).toEqual({ video: "p", live: false, posted: "2026-12-29T09:00:00Z" });
    expect(choose(shelf({ ended: ended.slice(2) }), "KE", "", now)).toMatchObject({ video: "c" });
    expect(choose(shelf(), "KE", "", now)).toEqual({ video: null, live: false });
  });
  it("never what is closed to the visitor's country", () => {
    const live = [{ id: "home", at: "", allowed: ["TG"] }, { id: "most", at: "", blocked: ["DE"] }];
    expect([choose(shelf({ live }), "TG").video, choose(shelf({ live }), "KE").video, choose(shelf({ live }), "DE").video]).toEqual(["home", "most", null]);
  });
  it("is looked up with few questions, and its clips and closed videos are left out", async () => {
    const asked: string[] = [];
    const video = (id: string, more: object = {}) => ({ id, snippet: { publishedAt: `2026-12-${id}T00:00:00Z`, liveBroadcastContent: "none" }, contentDetails: { duration: "PT20M" }, ...more });
    const ask = (lists: Record<string, unknown[]>) => async (what: string, query: Record<string, string>) => {
      asked.push(what === "videos" ? what : query.playlistId.slice(0, 4));
      return (what === "videos" ? query.id.split(",").map((id) => Object.values(lists).flat().find((v) => (v as { id: string }).id === id)) : (lists[query.playlistId.slice(0, 4)] ?? []).map((v) => ({ contentDetails: { videoId: (v as { id: string }).id } }))) as never;
    };
    const UULF = [video("10"), video("12"), video("11", { contentDetails: { duration: "PT40S" } }), video("13", { status: { embeddable: false } })];
    expect((await readShelf("UCx", ask({ UULF }) as never, "", now)).programs.map((p) => p.id)).toEqual(["12", "10"]);
    expect(asked).toEqual(["UULV", "UULF", "videos"]);
    asked.length = 0;
    const UULV = [video("20", { snippet: { publishedAt: "", liveBroadcastContent: "live" } })];
    expect(await readShelf("UCx", ask({ UULF, UULV }) as never, "", now)).toEqual({ live: [{ id: "20", at: "" }], ended: [], programs: [] });
    expect(asked).toEqual(["UULV", "videos"]);
  });
  it("is only asked about when it is on our list", async () => {
    expect((await get("/api/live-now/UCnobodyknowsthischannel", { YOUTUBE_API_KEY: "k" })).status).toBe(404);
    expect(calls).toEqual([]);
    expect((await get(`/api/live-now/${Object.keys(tubes)[0]}`)).status).toBe(503);
  });
});
