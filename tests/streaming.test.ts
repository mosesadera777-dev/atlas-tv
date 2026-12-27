import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { freeIn } from "@/content/free-services";
import { COVERED, servicesIn } from "@/content/streaming";
import { SERVICES, type Edition, type FreeList } from "@/lib/streaming";
import { pictureUrl, titleHref, type TitleDetail } from "@/lib/titles";
import worker, { StreamingMemory } from "../worker/index";
import { PER_DAY } from "../worker/streaming";

const KEY = "streaming-key-123";
const show = (id: number, title: string, more: object = {}) => ({
  id: String(id), title, showType: "movie", releaseYear: 2026, overview: "What happens.", genres: [{ name: "Drama" }], cast: ["Somebody"], rating: 81, runtime: 100, tmdbId: `movie/${id + 1000}`,
  imageSet: { verticalPoster: { w240: `https://cdn.movieofthenight.com/show/${id}/240.jpg?Signature=secret` } },
  streamingOptions: { us: [{ service: { id: "netflix", name: "Netflix" }, type: "subscription", link: `https://www.netflix.com/title/${id}` }, { service: { id: "apple", name: "Apple TV" }, type: "rent", link: "javascript:alert(1)" }, { service: { id: "apple", name: "Apple TV" }, type: "buy", link: "https://tv.apple.com/1", price: { formatted: "9.99 USD" } }] },
  ...more,
});
let calls: URL[];
let status: number;
let store: Map<string, unknown>;
let env: Record<string, unknown>;
const unix = (day: string) => Date.parse(day) / 1000;
beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-27T08:00:00Z") });
  calls = [];
  status = 200;
  store = new Map();
  const cache = new Map<string, Response>();
  vi.stubGlobal("caches", { default: { match: async (r: Request) => cache.get(r.url)?.clone(), put: async (r: Request, res: Response) => void cache.set(r.url, res) } });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    calls.push(url);
    if (url.pathname === "/3/tv/9") return Response.json({ id: 9, name: "Second", poster_path: "/nine.jpg" });
    if (url.pathname.startsWith("/3/genre")) return Response.json({ genres: [] });
    if (url.pathname.startsWith("/3/discover")) return Response.json({ page: 1, total_pages: 1, results: [{ id: 70, [url.pathname.endsWith("tv") ? "name" : "title"]: `Free in ${url.searchParams.get("watch_region")}` }] });
    if (url.pathname.endsWith("trailers.json")) return Response.json({ films: [{ id: "aaaaaaaaaaa", title: "First | Official Trailer | Netflix", by: "netflix", seconds: 90, at: "2026-12-01" }], live: [] });
    if (url.pathname.endsWith("new-episodes.json")) return Response.json({ syncedAt: "2026-12-27T00:00:00Z", episodes: [{ id: 7, show: "Maze", on: "HBO", day: "2026-12-28", genres: [], weight: 90 }] });
    if (url.hostname !== "api.movieofthenight.com") return new Response("{}", { status: 404 });
    expect(new Headers(init?.headers).get("X-API-Key")).toBe(KEY);
    if (status !== 200) return new Response(KEY, { status });
    if (url.pathname === "/v4/shows/search/filters") {
      const free = (id: string, name: string) => ({ service: { id, name }, type: "free", link: `https://${id}.example/1` });
      const at = (id: number, options: object[]) => show(id, `Film ${id}`, { streamingOptions: { [url.searchParams.get("country")!]: options } });
      if (url.searchParams.get("show_type") === "series") return Response.json({ shows: [], hasMore: false });
      if (url.searchParams.get("cursor")) return Response.json({ shows: [at(23, [free("plex", "Plex")])], hasMore: true, nextCursor: "later" });
      return Response.json({ shows: [at(21, [free("tubi", "Tubi"), free("plex", "Plex")]), at(22, [{ ...free("plex", "Plex"), type: "rent" }])], hasMore: true, nextCursor: "next" });
    }
    if (url.pathname === "/v4/shows/top") return Response.json([show(1, "First"), show(2, "Second", { showType: "series", releaseYear: undefined, firstAirYear: 2020, seasonCount: 3, tmdbId: "tv/9" })]);
    const isNew = url.searchParams.get("change_type") === "new";
    const change = (showId: string, service: string, day: string) => ({ showId, service: { id: service }, timestamp: unix(day) });
    return Response.json({
      changes: isNew ? [change("3", "hbo", "2026-12-26"), change("4", "hbo", "2026-12-25"), change("3", "tubi", "2026-12-25")] : [change("3", "netflix", "2027-01-02"), change("3", "netflix", "2027-01-05"), { showId: "4", service: { id: "netflix" } }],
      shows: { 3: show(3, "Third"), 4: show(4, "Old one", { releaseYear: 1990 }) },
    });
  });
  const waiting: Promise<unknown>[] = [];
  const storage = { get: async (k: string) => store.get(k), delete: async (k: string) => store.delete(k), put: async (k: string | object, v?: unknown) => (typeof k === "string" ? void store.set(k, v) : Object.entries(k).forEach(([a, b]) => store.set(a, b))) };
  env = { STREAMING_KEY: KEY };
  const memory = new StreamingMemory({ storage, waitUntil: (p: Promise<unknown>) => waiting.push(p) } as never, env as never);
  env.STREAMING = { idFromName: () => "", get: () => ({ fetch: async (url: string) => { const res = await memory.fetch(new Request(url)); return res; } }) };
  env.settle = () => Promise.all(waiting);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
async function get(path: string, country = "US") {
  const request = Object.assign(new Request(`https://tv.test/api/${path}`), { cf: { country } });
  const res = await worker.fetch(request as never, env as never, { waitUntil: () => {} } as never);
  const text = await res.clone().text();
  expect(text).not.toContain(KEY);
  expect(text).not.toContain("Signature");
  return res;
}
const edition = async (country?: string) => (await (await get("streaming", country)).json()) as Edition;
const asked = () => calls.filter((c) => c.hostname === "api.movieofthenight.com");

describe("what the streaming services show", () => {
  it("lists what is on top, new and coming, for the visitor's country", async () => {
    const { source, country, services, fresh, soon } = await edition();
    expect([source, country]).toEqual(["streaming", "US"]);
    expect(services.map((s) => s.id)).toEqual(["netflix", "hbo", "prime", "disney", "apple", "hulu", "paramount"]);
    expect(services[0].films).toEqual([{ kind: "stream", id: 1, title: "First", genres: ["Drama"], date: "2026", rating: 8.1, poster: "/api/streaming/picture/us/1/poster" }]);
    expect(services[0].series[0]).toMatchObject({ title: "Second", series: true, date: "2020" });
    // Not the old film, nor a service that we do not list, and each title once.
    expect(new Set(fresh.map((a) => `${a.service} ${a.date} ${a.title.title}`))).toEqual(new Set(["hbo 2026-12-26 Third"]));
    expect(soon.map((a) => `${a.service} ${a.date} ${a.title.title}`)).toEqual(["netflix 2027-01-02 Third"]);
  });
  it("asks once for everybody, and never more than the free plan has", async () => {
    await Promise.all([edition(), edition(), edition()]);
    expect(asked()).toHaveLength(10);
    await edition("KE"); // not covered, so it is the same list
    expect(asked()).toHaveLength(10);
    for (const c of COVERED) await edition(c.toUpperCase());
    expect(asked().length).toBeLessThanOrEqual(PER_DAY);
    expect(PER_DAY * 31).toBeLessThanOrEqual(1000);
    // Countries that wait their turn get the list of the home country meanwhile, and it says so.
    expect((await edition("VE")).country).toBe("US");
  });
  it("leaves enough requests for the home country", async () => {
    for (const c of ["GB", "DE", "FR", "ZA", "BR"]) await edition(c);
    expect((await edition("US")).country).toBe("US");
    expect(asked().filter((c) => c.searchParams.get("country") === "us")).toHaveLength(10);
    expect(asked().length).toBeLessThanOrEqual(PER_DAY);
  });
  it("shows yesterday's list at once and renews it behind", async () => {
    await edition();
    vi.setSystemTime(Date.parse("2026-12-28T09:00:00Z"));
    expect((await edition()).at.slice(0, 10)).toBe("2026-12-27");
    await (env.settle as () => Promise<unknown>)();
    expect((await edition()).at.slice(0, 10)).toBe("2026-12-28");
  });
  it("links to the page with cast and trailers while there is a key for TMDB", async () => {
    env.TMDB_API_KEY = "tmdb";
    const [film] = (await edition()).services[0].films;
    expect(titleHref(film)).toBe("/title?movie=1001&on=1");
  });
  it("shows a title with trailers and links to the services", async () => {
    await edition();
    const t = (await (await get("titles/stream/1", "KE")).json()) as TitleDetail;
    expect(t).toMatchObject({ kind: "stream", about: "What happens.", minutes: 100, offersIn: "US", trailers: [{ id: "aaaaaaaaaaa" }], cast: [{ name: "Somebody" }] });
    expect(t.offers).toEqual([{ service: "Netflix", type: "subscription", link: "https://www.netflix.com/title/1" }, { service: "Apple TV", type: "buy", link: "https://tv.apple.com/1", price: "9.99 USD" }]);
    expect((await get("titles/stream/99")).status).toBe(404);
  });
  it("sends the browser to the pictures of TMDB, or else to those of the service", async () => {
    await edition();
    const at = async (path: string) => {
      const res = await get(`streaming/picture/${path}`);
      return res.headers.get("Location") ?? res.status;
    };
    expect(await at("us/1/poster")).toMatch(/^https:\/\/cdn\.movieofthenight\.com\//);
    env.TMDB_API_KEY = "x";
    for (let i = 0; i < 3; i++) expect(await at("us/2/poster")).toBe("https://image.tmdb.org/t/p/w500/nine.jpg");
    expect(calls.filter((c) => c.pathname === "/3/tv/9")).toHaveLength(1);
    expect(calls.some((c) => c.hostname === "cdn.movieofthenight.com")).toBe(false);
    for (const path of ["us/77/poster", "us/1/other", "us/https:%2F%2Fevil.test/poster", ""]) expect(await at(path)).toBe(404);
    expect(pictureUrl("/api/streaming/picture/us/1/poster", "poster")).toContain("/api/streaming/picture/us/1/poster");
  });
});
describe("what is free elsewhere", () => {
  const free = async (country = "US") => (await (await get("free", country)).json()) as FreeList;
  const settle = () => (env.settle as () => Promise<unknown>)();
  it("answers at once, and has the services' links for the next visitor", async () => {
    env.TMDB_API_KEY = "tmdb";
    const first = await free();
    expect(first).toMatchObject({ source: "tmdb", country: "US", films: [{ title: { title: "Free in US" }, on: [] }] });
    await settle();
    const next = await free();
    expect(next.source).toBe("streaming");
    // Not the one that is only to rent.
    expect(next.films.map((f) => [f.title.id, f.title.stream, f.on])).toEqual([[1021, 21, ["Tubi", "Plex"]], [1023, 23, ["Plex"]]]);
    expect(asked()).toHaveLength(3);
    expect(asked()[0].searchParams.get("catalogs")).toMatch(/^plex\.free,.*tubi\.free/);
    const page = (await (await get("titles/stream/21")).json()) as TitleDetail;
    expect(page.offers).toEqual([{ service: "Tubi", type: "free", link: "https://tubi.example/1" }, { service: "Plex", type: "free", link: "https://plex.example/1" }]);
  });
  it("keeps enough requests for the lists of the big services", async () => {
    for (const c of COVERED) {
      await free(c);
      await settle();
    }
    expect(asked()).toHaveLength(9);
    expect((await edition()).source).toBe("streaming");
    expect(asked()).toHaveLength(19);
    for (const c of COVERED) await edition(c);
    expect(asked().length).toBeLessThanOrEqual(PER_DAY);
  });
  it("renews the list after some days, and shows no old one", async () => {
    await free();
    await settle();
    vi.setSystemTime(Date.parse("2027-01-03T09:00:00Z"));
    expect((await free()).at?.slice(0, 10)).toBe("2026-12-27");
    await settle();
    expect((await free()).at?.slice(0, 10)).toBe("2027-01-03");
    status = 500;
    vi.setSystemTime(Date.parse("2027-01-20T09:00:00Z"));
    expect(await free()).toMatchObject({ source: "none", films: [] });
  });
  it("uses TMDB where there are no lists, and never shows those of another country", async () => {
    expect(await free("KE")).toMatchObject({ source: "none", country: "KE", films: [] });
    env.TMDB_API_KEY = "tmdb";
    expect(await free("KE")).toMatchObject({ source: "tmdb", country: "KE", films: [{ title: { title: "Free in KE" } }], series: [{ title: { kind: "tv" } }] });
    expect(asked()).toHaveLength(0);
  });
  it("asks only for countries that the source has, and each service once", () => {
    for (const c of COVERED) expect(new Set(freeIn(c)).size).toBe(freeIn(c).length);
    expect(freeIn("us")).toEqual(expect.arrayContaining(["tubi.free", "plex.free", "plutotv.free", "roku.free"]));
    expect(freeIn("GB")).toContain("itvx.free");
    expect(Math.max(...COVERED.map((c) => freeIn(c).length))).toBeLessThanOrEqual(32);
    expect(freeIn("KE")).toEqual([]);
  });
});
describe("without the lists of the services", () => {
  it("uses TVmaze when there is no key", async () => {
    delete env.STREAMING_KEY;
    const { source, services, soon } = await edition();
    expect(source).toBe("tvmaze");
    expect(services).toMatchObject([{ id: "hbo", films: [], series: [{ kind: "show", id: 7, title: "Maze" }] }]);
    expect(soon.map((a) => a.date)).toEqual(["2026-12-28"]);
    expect(asked()).toHaveLength(0);
  });
  it("uses TVmaze when the key is wrong, and does not keep asking", async () => {
    status = 401;
    expect((await edition()).source).toBe("tvmaze");
    const before = asked().length;
    expect((await edition()).source).toBe("tvmaze");
    expect(asked()).toHaveLength(before);
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain(KEY);
  });
});
it("knows the services by country", () => {
  expect(COVERED).toHaveLength(70);
  expect(new Set(COVERED).size).toBe(COVERED.length);
  const known = new Set<string>(SERVICES.map((s) => s.id));
  for (const c of COVERED) expect(servicesIn(c)!.every((s) => known.has(s))).toBe(true);
  expect(servicesIn("KE")).toBeUndefined();
});
