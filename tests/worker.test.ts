import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import worker from "../worker/index";

const entry = (id: string, title: string, at: string) => `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title><published>${at}</published></entry>`;
const LIVEMODE = "rYhacSar0c5Oq_Qdl3SH-g";
const WSL = "nQpt1UxLq00NFULxTDHMww";
const calls: string[] = [];
let api: unknown = null;
let feedsWork = true;
let store: Map<string, Response>;

beforeEach(() => {
  calls.length = 0;
  api = null;
  feedsWork = true;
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
    if (url.includes("googleapis.com")) return api ? Response.json(api) : new Response("", { status: 403 });
    if (url.includes("football-data.org")) {
      expect(new Headers(init?.headers).get("X-Auth-Token")).toBe("fd");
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

describe("matches", () => {
  it("lists matches only, newest first, without a key and without limited leagues", async () => {
    const r = await get("/api/matches");
    expect(ids(r)).toEqual(["aaaaaaaaaaa", "bbbbbbbbbbb"]);
    expect(r.body).toMatchObject({ checked: false });
    expect(calls.length).toBeLessThanOrEqual(45); // a free Worker may send 50, and the API and the cache need a few
  });
  it("asks YouTube once for everybody", async () => {
    await get("/api/matches");
    const before = calls.length;
    await get("/api/matches", {}, "GB");
    expect(calls.length).toBe(before);
  });
  it("with a key: live first, blocked and unembeddable videos out, per country", async () => {
    const item = (id: string, live: string, more = {}) => ({ id, snippet: { liveBroadcastContent: live }, status: { embeddable: true }, contentDetails: {}, ...more });
    api = { items: [item("aaaaaaaaaaa", "none"), item("bbbbbbbbbbb", "live", { contentDetails: { regionRestriction: { blocked: ["US"] } } }), item("ddddddddddd", "none", { contentDetails: { regionRestriction: { allowed: ["DE"] } } })] };
    const env = { YOUTUBE_API_KEY: "secret-key" };
    const kenya = await get("/api/matches", env);
    expect(ids(kenya)).toEqual(["bbbbbbbbbbb", "aaaaaaaaaaa"]);
    expect(kenya.body).toMatchObject({ checked: true, videos: [{ live: true }, { live: false }] });
    expect(ids(await get("/api/matches", env, "US"))).toEqual(["aaaaaaaaaaa"]);
    expect(ids(await get("/api/matches", env, "DE"))).toContain("ddddddddddd");
    expect(kenya.headers.get("cache-control")).toContain("private");
    expect(JSON.stringify(kenya.body)).not.toMatch(/secret-key|allowed|blocked/);
  });
  it("shows a broadcaster's match only where it is open, once, and with its planned start", async () => {
    const soon = new Date(Date.now() + 3600_000).toISOString();
    const late = new Date(Date.now() + 90 * 3600_000).toISOString();
    const pt = { regionRestriction: { allowed: ["PT"] } };
    const up = (id: string, scheduledStartTime: string) => ({ id, snippet: { liveBroadcastContent: "upcoming" }, status: { embeddable: true }, contentDetails: pt, liveStreamingDetails: { scheduledStartTime } });
    api = { items: [up("eeeeeeeeeee", soon), up("fffffffffff", soon), up("aaaaaaaaaaa", late)] };
    const env = { YOUTUBE_API_KEY: "k" };
    const pl = await get("/api/videos/premier-league", env, "PT");
    expect(pl.body).toMatchObject({ checked: true, videos: [{ id: "eeeeeeeeeee", league: "premier-league", by: "livemodetv", starts: soon, live: false }] });
    expect(ids(pl)).toHaveLength(1);
    expect(calls.length).toBeLessThanOrEqual(45);
    expect(ids(await get("/api/videos/premier-league", env, "KE"))).toEqual([]);
    expect(ids(await get("/api/matches", env, "PT"))).toEqual(["eeeeeeeeeee"]);
  });
  it("still answers when the key is refused, and says so when YouTube is down", async () => {
    const refused = await get("/api/matches", { YOUTUBE_API_KEY: "wrong" });
    expect(ids(refused)).toEqual(["aaaaaaaaaaa", "bbbbbbbbbbb"]);
    expect(refused.body).toMatchObject({ checked: false });
    store.clear();
    feedsWork = false;
    expect((await get("/api/matches")).status).toBe(503);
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
