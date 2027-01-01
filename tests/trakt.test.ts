import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withBase } from "@/config/site";
import { pictureUrl, titleHref, type Episode, type Found, type Genres, type Rows, type TitleDetail } from "@/lib/titles";
import worker, { TraktMemory } from "../worker/index";

const ID = "trakt-client-id-0123456789";
const img = (path: string) => [`walter-r2.trakt.tv/images/${path}.jpg.webp`];
const film = (tmdb: number | null, title: string, more: object = {}) => ({ title, year: 2026, ids: { trakt: 900 + (tmdb ?? 0), tmdb }, released: "2026-12-18", rating: 7.849, votes: 50, genres: ["science-fiction"], images: { poster: img("movies/000/012/601/posters/thumb/e0d9"), fanart: img("movies/000/012/601/fanarts/medium/5aab") }, trailer: "https://youtube.com/watch?v=aaaaaaaaaaa", overview: "What happens.", runtime: 120, status: "released", ...more });
const series = { ...film(2, "A Series", { released: undefined, first_aired: "2026-10-01T02:00:00.000Z", network: "HBO", trailer: "http://evil.test/watch?v=aaaaaaaaaaa" }) };
const TRAKT: Record<string, unknown> = {
  "movies/boxoffice": [{ revenue: 41_900_000, movie: film(1, "A Film") }, { revenue: 5, movie: film(null, "Without a number") }],
  "movies/trending": [{ watchers: 9, movie: film(1, "A Film") }],
  "shows/trending": [{ watchers: 9, show: series }],
  "movies/anticipated": [{ list_count: 9, movie: film(3, "Next", { released: "2999-01-01", votes: 1 }) }, { list_count: 8, movie: film(4, "Already out") }],
  "search/movie/exact": [{ type: "movie", movie: film(1, "A Film") }],
  "search/show/exact": [],
  "search/movie,show": [{ type: "show", show: series }, { type: "movie", movie: film(1, "A Film") }],
  "search/person": [{ type: "person", person: { name: "Somebody", ids: { trakt: 5 }, images: { headshot: img("people/000/000/005/headshots/thumb/aa") }, known_for_department: "acting" } }],
  "genres/movies": [{ name: "Science Fiction", slug: "science-fiction" }, { name: "None", slug: "none" }],
  "genres/shows": [{ name: "Drama", slug: "drama" }],
  "movies/popular": [film(1, "A Film")],
  "shows/popular": [series],
  "search/tmdb/1": [{ type: "movie", movie: film(1, "A Film") }],
  "search/tmdb/2": [{ type: "show", show: series }],
  "search/tmdb/99": [],
  "movies/901/people": { cast: [{ characters: ["The hero"], person: { name: "Somebody", images: { headshot: ["https://evil.test/a.jpg"] } } }] },
  "movies/901/related": [film(7, "Another", { images: { poster: ["media.trakt.tv/movies/1264641/medium/poster.webp"] } })],
  "shows/902/people": { cast: [] },
  "shows/902/related": [],
  "shows/902/seasons": [{ number: 0, title: "Specials", episode_count: 1 }, { number: 1, title: null, episode_count: 8, first_aired: "2026-10-01T02:00:00.000Z" }],
  "shows/902/seasons/1": [{ number: 1, title: "Pilot", first_aired: "2026-10-01T02:00:00.000Z", runtime: 50, rating: 8, votes: 3, overview: "It starts.", images: { screenshot: img("episodes/000/000/001/screenshots/thumb/bb") } }],
  "people/5/movies": { cast: [{ movie: film(1, "A Film") }, { movie: film(1, "A Film") }] },
  "people/5/shows": { cast: [{ show: series }] },
};
let calls: URL[];
let tmdbWorks: boolean;
let status: Record<string, number>;
let alarm: number | null;
let memory: { TRAKT: object };
let ring: () => Promise<void>;
let own: Record<string, string>;
beforeEach(() => {
  calls = [];
  tmdbWorks = true;
  status = {};
  const store = new Map<string, Response>();
  alarm = null;
  const kept = new Map<string, unknown>();
  const storage = { get: async (k: string) => kept.get(k), put: async (o: object) => Object.entries(o).forEach(([k, v]) => kept.set(k, v)), delete: async (ks: string[]) => ks.forEach((k) => kept.delete(k)), getAlarm: async () => alarm, setAlarm: async (at: number) => void (alarm = at) };
  own = { TRAKT_CLIENT_ID: ID };
  const object = new TraktMemory({ storage, waitUntil: () => {} } as never, own as never);
  memory = { TRAKT: { idFromName: () => "", get: () => ({ fetch: (u: string, init?: RequestInit) => object.fetch(new Request(u, init)) }) } };
  // What Cloudflare does when the time has come.
  ring = async () => {
    alarm = null;
    await object.alarm();
    store.clear();
  };
  vi.stubGlobal("caches", { default: { match: async (r: Request) => store.get(r.url)?.clone(), put: async (r: Request, res: Response) => void store.set(r.url, res) } });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    calls.push(url);
    if (url.hostname === "walter-r2.trakt.tv") return new Response("picture", { headers: { "Content-Type": "image/webp" } });
    if (url.pathname.endsWith("new-episodes.json")) {
      const day = new Date().toISOString().slice(0, 10);
      return Response.json({ syncedAt: day, episodes: [{ id: 7, show: "Maze", on: "HBO", day, genres: [], weight: 90 }] });
    }
    if (url.hostname === "api.tvmaze.com") return Response.json([]);
    if (url.hostname === "api.themoviedb.org") {
      if (!tmdbWorks) return new Response("{}", { status: 500 });
      if (url.pathname.endsWith("/movie/1")) return Response.json({ id: 1, title: "A Film", poster_path: "/tmdb.jpg" });
      return url.pathname.endsWith("/movie/12345") ? new Response("{}", { status: 404 }) : Response.json({ results: [], genres: [] });
    }
    if (url.hostname !== "api.trakt.tv") return new Response("{}", { status: 404 });
    const h = new Headers(init?.headers);
    expect([h.get("trakt-api-key"), h.get("trakt-api-version")]).toEqual([ID, "2"]);
    const path = decodeURIComponent(url.pathname.slice(1));
    if (status[path] || status.all) return new Response(ID, { status: status[path] ?? status.all, headers: { "Retry-After": "184" } });
    return path in TRAKT ? Response.json(TRAKT[path]) : new Response("{}", { status: 404 });
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
async function ask(path: string, env: object = {}) {
  const waiting: Promise<unknown>[] = [];
  const request = Object.assign(new Request(`https://tv.test/api/titles/${path}`), { cf: { country: "KE" } });
  const res = await worker.fetch(request as never, { TRAKT_CLIENT_ID: ID, ...memory, ...env } as never, { waitUntil: (p: Promise<unknown>) => waiting.push(p) } as never);
  const text = await res.clone().text();
  await Promise.all(waiting);
  expect(text).not.toContain(ID);
  return res;
}
/** One visitor comes, and then the lists are fetched. */
const warm = async () => {
  await get("source");
  await ring();
};
const get = async <T>(path: string, env?: object) => (await (await ask(path, env)).json()) as T;

describe("the lists of Trakt", () => {
  it("begin with the box office, and take what is on today from TVmaze", async () => {
    await warm();
    const { source, rows } = await get<Rows>("rows");
    expect(source).toBe("trakt");
    expect(rows.map((r) => [r.id, r.from, r.list.map((t) => t.title)])).toEqual([["boxoffice", "trakt", ["A Film"]], ["series", "trakt", ["A Series"]], ["trending", "trakt", ["A Film"]], ["today", undefined, ["Maze"]], ["upcoming", "trakt", ["Next"]]]);
    expect(rows[0].list[0]).toEqual({ kind: "movie", id: 1, title: "A Film", date: "2026-12-18", rating: 7.8, poster: "/api/titles/picture/walter-r2/images/movies/000/012/601/posters/thumb/e0d9.jpg.webp", genres: ["Science Fiction"], earned: 41_900_000 });
    expect(rows[4].list[0].rating).toBeUndefined();
    expect(titleHref(rows[1].list[0])).toBe("/title?tv=2");
  });
  it("are asked for once, not by every visitor", async () => {
    await warm();
    for (let i = 0; i < 5; i++) await get("rows");
    expect(calls.filter((c) => c.hostname === "api.trakt.tv")).toHaveLength(4);
  });
  it("wait as long as Trakt says, and go on where they stopped", async () => {
    status = { "shows/trending": 429 };
    await warm();
    // The box office is there already.
    expect(await get("source")).toMatchObject({ source: "tvmaze", trakt: "refused with 429, try again in 184 s", lists: 1 });
    expect((await get<Rows>("rows")).rows.map((r) => r.id)).toEqual(["boxoffice", "trending", "today"]);
    const wait = (alarm! - Date.now()) / 1000;
    expect(wait).toBeGreaterThan(184);
    expect(wait).toBeLessThan(192);
    const due = alarm;
    await get("source");
    expect(alarm).toBe(due);
    status = {};
    await ring();
    expect(await get("source")).toMatchObject({ source: "trakt", trakt: "works", lists: 4 });
    expect(calls.filter((c) => c.pathname === "/movies/boxoffice")).toHaveLength(1);
    expect(await get("source")).toMatchObject({ posters: "4 of 4", poster: "/api/titles/picture/walter-r2/images/movies/000/012/601/posters/thumb/e0d9.jpg.webp" });
  });
  it("wait longer every time, and give up until the next visitor", async () => {
    status = { all: 429 };
    await get("source");
    const waits: number[] = [];
    for (let i = 0; alarm !== null; i++) {
      expect(i).toBeLessThan(20);
      await ring();
      if (alarm !== null) waits.push(alarm - Date.now());
    }
    expect(waits).toHaveLength(13);
    expect(waits.at(-1)).toBeGreaterThan(3600_000);
    await get("source");
    expect(alarm).not.toBeNull();
  });
  it("leave the page to the next source when the key is wrong", async () => {
    status = { all: 403 };
    await warm();
    expect(await get("source")).toMatchObject({ source: "tvmaze", lists: 0 });
    expect((await get<Rows>("rows")).source).toBe("tvmaze");
    expect(calls.filter((c) => c.hostname === "api.trakt.tv")).toHaveLength(1);
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain(ID);
  });
});
describe("films and series from Trakt", () => {
  beforeEach(async () => {
    await warm();
    calls = [];
  });
  it("let nobody wait: while there is TMDB, Trakt only gives its lists, with the posters of TMDB", async () => {
    const env = { TMDB_API_KEY: "x" };
    expect(await get("source", env)).toMatchObject({ source: "tmdb", lists: 4 });
    expect((await get<Rows>("rows", env)).rows[0].list[0]).toMatchObject({ title: "A Film", earned: 41_900_000, poster: "/api/titles/picture/of/movie/1" });
    const poster = await ask("picture/of/movie/1", env);
    expect([poster.status, poster.headers.get("Location")]).toEqual([302, "https://image.tmdb.org/t/p/w500/tmdb.jpg"]);
    expect((await get<Found>("search?q=film", env)).source).toBe("tmdb");
    expect(calls.some((c) => c.hostname === "api.trakt.tv")).toBe(false);
    expect((await ask("picture/of/movie/12345", env)).status).toBe(404);
  });
  it("answers when TMDB does not", async () => {
    tmdbWorks = false;
    expect((await get<Found>("search?q=film", { TMDB_API_KEY: "x" })).source).toBe("trakt");
  });
  it("lets the next source answer when Trakt refuses in between, and leaves Trakt alone for a while", async () => {
    expect(await get("source")).toMatchObject({ source: "trakt", trakt: "works", lists: 4 });
    status = { "search/movie,show": 429 };
    expect((await get<Found>("search?q=film")).source).toBe("tvmaze");
    const before = calls.filter((c) => c.hostname === "api.trakt.tv").length;
    expect(await get("source")).toMatchObject({ source: "tvmaze", trakt: "refused with 429, try again in 184 s", lists: 4 });
    // Its lists are kept, so they stay.
    expect((await get<Rows>("rows")).source).toBe("trakt");
    expect(calls.filter((c) => c.hostname === "api.trakt.tv")).toHaveLength(before);
  });
  it("finds a title once, the exact name first, and people", async () => {
    const found = await get<Found>("search?q=a%20film%3A%20(x)");
    expect(found.titles.map((t) => t.title)).toEqual(["A Film", "A Series"]);
    expect(found.people).toEqual([{ kind: "person", id: 5, name: "Somebody", photo: "/api/titles/picture/walter-r2/images/people/000/000/005/headshots/thumb/aa.jpg.webp", known: "Acting" }]);
    expect(calls.find((c) => c.pathname.endsWith("exact"))!.searchParams.get("query")).toBe("a film   x");
  });
  it("filters by genre and year", async () => {
    expect(await get<Genres>("genres")).toEqual({ movie: [{ id: "science-fiction", name: "Science Fiction" }], tv: [{ id: "drama", name: "Drama" }] });
    const { titles } = await get<Found>("browse?movie=science-fiction&tv=any&year=2026");
    expect(titles.map((t) => t.kind)).toEqual(["movie", "tv"]);
    const asked = calls.find((c) => c.pathname === "/movies/popular")!.searchParams;
    expect([asked.get("genres"), asked.get("years")]).toEqual(["science-fiction", "2026"]);
    expect((await ask("browse?movie=../x")).status).toBe(400);
  });
  it("shows a film under the same address as before", async () => {
    const t = await get<TitleDetail>("movie/1");
    expect(t).toMatchObject({ kind: "movie", id: 1, about: "What happens.", minutes: 120, status: "Released", trailers: [{ id: "aaaaaaaaaaa" }], cast: [{ name: "Somebody", as: "The hero" }], similar: [{ id: 7, poster: "/api/titles/picture/media/movies/1264641/medium/poster.webp" }] });
    // A picture from elsewhere is not passed on.
    expect(t.cast[0].photo).toBeUndefined();
    expect((await ask("movie/99")).status).toBe(404);
  });
  it("shows seasons and episodes, and only trailers on YouTube", async () => {
    const t = await get<TitleDetail>("tv/2");
    expect(t.trailers).toEqual([]);
    expect(t.on).toBe("HBO");
    expect(t.seasons.map((s) => [s.number, s.name, s.episodes])).toEqual([[1, "Season 1", 8], [0, "Specials", 1]]);
    const { episodes } = await get<{ episodes: Episode[] }>("tv/2/season/1");
    expect(episodes[0]).toMatchObject({ number: 1, name: "Pilot", date: "2026-10-01", minutes: 50, rating: 8, about: "It starts." });
  });
  it("keeps the page when a part of it fails", async () => {
    status = { "movies/901/people": 500, "movies/901/related": 500 };
    expect(await get("movie/1")).toMatchObject({ title: "A Film", cast: [], similar: [] });
  });
  it("shows saved pages while Trakt refuses, and posters with them", async () => {
    // After the lists come the pages of their titles, slowly.
    await get("source");
    await ring();
    const asked = calls.filter((c) => c.hostname === "api.trakt.tv").length;
    await ring();
    expect(alarm).toBeNull();
    expect(calls.filter((c) => c.hostname === "api.trakt.tv")).toHaveLength(asked);
    status = { all: 429 };
    calls = [];
    expect(await get("movie/1")).toMatchObject({ title: "A Film", cast: [{ name: "Somebody" }], similar: [{ id: 7 }] });
    expect(await get("tv/2")).toMatchObject({ title: "A Series", on: "HBO" });
    expect((await ask("picture/of/movie/1")).headers.get("Location")).toBe(withBase("/api/titles/picture/walter-r2/images/movies/000/012/601/posters/thumb/e0d9.jpg.webp"));
    expect(calls.filter((c) => c.hostname === "api.trakt.tv")).toEqual([]);
    // Nobody has opened this one yet, so there is only an honest answer.
    const other = await ask("movie/7");
    expect([other.status, await other.json()]).toEqual([503, { error: "busy" }]);
    // Once it has refused, films of its lists can still be found.
    expect((await get<Found>("search?q=film")).titles.map((t) => t.title)).toEqual(["A Film"]);
  });
  it("saves the page that somebody opens", async () => {
    await get("tv/2");
    status = { all: 429 };
    await get("search?q=x1");
    expect(await get("tv/2")).toMatchObject({ title: "A Series", seasons: [{ number: 1 }, { number: 0 }] });
  });
  it("collects no pages while TMDB answers", async () => {
    own.TMDB_API_KEY = "x";
    await get("source");
    await ring();
    expect(calls.filter((c) => c.hostname === "api.trakt.tv")).toEqual([]);
    expect(alarm).toBeNull();
  });
  it("shows what somebody plays in", async () => {
    expect((await get<Found>("person/5")).titles.map((t) => t.title)).toEqual(["A Film", "A Series"]);
  });
  it("keeps pictures, and passes on nothing but pictures of Trakt", async () => {
    const path = "picture/walter-r2/images/movies/000/012/601/posters/thumb/e0d9.jpg.webp";
    for (let i = 0; i < 3; i++) expect(await (await ask(path)).text()).toBe("picture");
    expect(calls).toHaveLength(1);
    expect((await ask(path)).headers.get("Cache-Control")).toContain("max-age=2592000");
    for (const bad of ["picture/evil/movies/1/a.jpg", "picture/walter-r2/images/users/1/a.jpg", "picture/walter-r2/images/movies/..%2Fx/a.jpg", "picture/evil.test%2F/movies/1/a.jpg", "picture"]) expect((await ask(bad)).status).toBe(404);
    expect(calls).toHaveLength(1);
    expect(pictureUrl(`/api/titles/${path}`, "poster")).toBe(withBase(`/api/titles/${path}`));
  });
});
