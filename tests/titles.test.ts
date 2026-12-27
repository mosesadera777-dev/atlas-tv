import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { backdropSet, pictureUrl, titleHref, type Found, type Rows, type TitleDetail } from "@/lib/titles";
import worker from "../worker/index";

const KEY = "0123456789abcdef0123456789abcdef";
let calls: { url: URL; auth: string | null }[];
let refuse: Record<string, number>;
const film = { id: 1, title: "A Film", release_date: "2999-01-02", vote_average: 7.849, vote_count: 10, poster_path: "/p.jpg", genre_ids: [28], popularity: 5 };
const series = { id: 2, name: "A Series", first_air_date: "2026-10-01", vote_average: 9, vote_count: 2, poster_path: null, genre_ids: [18], popularity: 9 };
const page = (...results: object[]) => ({ page: 1, total_pages: 2, results });
const TMDB: Record<string, unknown> = {
  "genre/movie/list": { genres: [{ id: 28, name: "Action" }] },
  "genre/tv/list": { genres: [{ id: 18, name: "Drama" }] },
  "trending/all/week": page({ ...film, media_type: "movie" }, { ...series, media_type: "tv" }, { id: 3, name: "Somebody", media_type: "person" }),
  "movie/now_playing": page(film),
  "tv/airing_today": page(series),
  "trending/tv/week": page(series),
  "movie/upcoming": page(film, { ...film, id: 9, release_date: "2020-01-01" }),
  "search/multi": page({ ...series, media_type: "tv" }, { id: 3, name: "Somebody", media_type: "person", profile_path: "/f.jpg", known_for: [film] }),
  "discover/movie": page(film),
  "discover/tv": page(series),
  "person/3/combined_credits": { cast: [{ ...film, media_type: "movie" }, { ...film, media_type: "movie" }] },
  "movie/1": {
    ...film, overview: "What happens.", runtime: 120, backdrop_path: "/b.jpg", genres: [{ name: "Action" }],
    videos: { results: [
      { key: "aaaaaaaaaaa", site: "YouTube", type: "Trailer", official: false, name: "By a fan", published_at: "2026-12-03" },
      { key: "bbbbbbbbbbb", site: "YouTube", type: "Teaser", official: true, name: "Teaser", published_at: "2026-12-02", iso_639_1: "en" },
      { key: "ccccccccccc", site: "YouTube", type: "Trailer", official: true, name: "Trailer", published_at: "2026-12-01", iso_639_1: "en" },
      { key: "ddddddddddd", site: "YouTube", type: "Trailer", official: true, name: "Bande-annonce", published_at: "2026-12-05", iso_639_1: "fr" },
      { key: "12345", site: "Vimeo", type: "Trailer", official: true, name: "Elsewhere", published_at: "2026-12-04" },
    ] },
    credits: { cast: [{ name: "Somebody", character: "The hero", profile_path: null }] },
    recommendations: page({ ...film, id: 4, media_type: "movie" }),
    "watch/providers": { results: { KE: { flatrate: [{ provider_name: "Showmax" }] }, US: { rent: [{ provider_name: "Apple TV" }] } } },
  },
  "tv/2/season/1": { episodes: [{ episode_number: 1, name: "Pilot", air_date: "2026-10-01", vote_average: 8, vote_count: 3, still_path: "/s.jpg", overview: "It starts." }] },
};
const show = { id: 7, name: "Maze", premiered: "2021-09-17", rating: { average: 7.9 }, image: { medium: "https://static.tvmaze.com/uploads/images/medium_portrait/576/1440521.jpg" }, genres: ["Drama"], summary: "<p>One &amp; <b>all</b>.</p>", runtime: null, averageRuntime: 59, status: "Ended", weight: 99, network: null, webChannel: { name: "Netflix" } };
const MAZE: Record<string, unknown> = {
  "search/shows": [{ show }, { show: { ...show, id: 8, genres: ["Adult"] } }],
  "search/people": [{ person: { id: 5, name: "Known", image: show.image, country: null } }, { person: { id: 6, name: "No picture", image: null, country: null } }],
  "shows/7": { ...show, _embedded: { cast: [{ person: { name: "Known", image: null }, character: { name: "Hero" } }], seasons: [{ id: 70, number: 1, name: "", episodeOrder: 9, premiereDate: "2021-09-17" }], images: [{ type: "background", resolutions: { original: { url: "https://static.tvmaze.com/uploads/images/original_untouched/348/9.jpg", width: 1920 } } }] } },
  "seasons/70/episodes": [{ number: 1, name: "One", airdate: "2021-09-17", runtime: 60, rating: { average: 8.1 }, image: null, summary: "<p>First.</p>" }],
};

beforeEach(() => {
  calls = [];
  refuse = {};
  const store = new Map<string, Response>();
  vi.stubGlobal("caches", { default: { match: async (r: Request) => store.get(r.url)?.clone(), put: async (r: Request, res: Response) => void store.set(r.url, res) } });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    calls.push({ url, auth: new Headers(init?.headers).get("Authorization") });
    const path = url.pathname.replace(/^\/(3\/)?/, "");
    if (refuse[path]) return new Response(`{"message":"${url.search}"}`, { status: refuse[path] });
    const data = url.hostname === "api.themoviedb.org" ? TMDB[path] : url.hostname === "api.tvmaze.com" ? MAZE[path] : undefined;
    return data ? Response.json(data) : new Response("{}", { status: 404 });
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
async function get<T>(path: string, key: string | undefined = KEY, country = "KE") {
  const request = Object.assign(new Request(`https://tv.test/api/titles/${path}`), { cf: { country } });
  const waiting: Promise<unknown>[] = [];
  const res = await worker.fetch(request as never, { TMDB_API_KEY: key } as never, { waitUntil: (p: Promise<unknown>) => waiting.push(p) } as never);
  await Promise.all(waiting);
  const text = await res.text();
  // Whatever happens, the key stays on the server.
  expect(text + JSON.stringify([...res.headers])).not.toContain(KEY);
  return { status: res.status, body: JSON.parse(text) as T, cache: res.headers.get("Cache-Control") };
}
const NONE = "" as string;

describe("films and series from TMDB", () => {
  it("shows four rows, without people and without films that are already out among the upcoming", async () => {
    const { body } = await get<Rows>("rows");
    expect(body.rows.map((r) => [r.id, r.list.map((t) => t.title)])).toEqual([["theaters", ["A Film"]], ["series", ["A Series"]], ["trending", ["A Film", "A Series"]], ["today", ["A Series"]], ["upcoming", ["A Film"]]]);
    expect(body.rows[2].list[0]).toEqual({ kind: "movie", id: 1, title: "A Film", date: "2999-01-02", rating: 7.8, poster: "/p.jpg", genres: ["Action"] });
    expect(body.rows[2].list[1]).toEqual({ kind: "tv", id: 2, title: "A Series", date: "2026-10-01", genres: ["Drama"] });
  });
  it("keeps the other rows when one fails", async () => {
    refuse = { "movie/now_playing": 500, "discover/movie": 500 };
    expect((await get<Rows>("rows")).body.rows.map((r) => r.id)).toEqual(["series", "trending", "today", "upcoming"]);
  });
  it("shows the one row that is left", async () => {
    refuse = Object.fromEntries(["trending/all/week", "movie/now_playing", "trending/tv/week", "tv/airing_today"].map((p) => [p, 500]));
    expect((await get<Rows>("rows")).body.rows.map((r) => r.id)).toEqual(["upcoming"]);
  });
  it("reports trouble when all rows fail", async () => {
    refuse = Object.fromEntries(["trending/all/week", "movie/now_playing", "trending/tv/week", "tv/airing_today", "genre/tv/list"].map((p) => [p, 500]));
    expect((await get("rows")).status).toBe(502);
  });
  it("says what is wrong without giving anything away", async () => {
    refuse = { "search/multi": 401 };
    expect(await get("search?q=film")).toMatchObject({ status: 503, body: { error: "bad_key" }, cache: "no-store" });
    refuse = { "search/multi": 429 };
    expect(await get("search?q=film")).toMatchObject({ status: 503, body: { error: "busy" } });
    refuse = { "search/multi": 500 };
    expect(await get("search?q=film")).toMatchObject({ status: 502, body: { error: "no_answer" } });
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain(KEY);
  });
  it("finds films, series and people at once", async () => {
    const { body } = await get<Found>("search?q=Some%20%20BODY");
    expect(body.titles.map((t) => t.kind)).toEqual(["tv"]);
    expect(body.people).toEqual([{ kind: "person", id: 3, name: "Somebody", photo: "/f.jpg", known: "A Film" }]);
    expect(body.more).toBe(true);
    expect(calls.find((c) => c.url.pathname.endsWith("multi"))!.url.searchParams.get("query")).toBe("some body");
  });
  it("sorts films and series of a genre into one list", async () => {
    const { body } = await get<Found>("browse?movie=28&tv=any&sort=popular&year=2026");
    expect(body.titles.map((t) => t.title)).toEqual(["A Series", "A Film"]);
    const [movie, tv] = calls.filter((c) => c.url.pathname.includes("discover")).map((c) => c.url.searchParams);
    expect([movie.get("with_genres"), movie.get("primary_release_year"), tv.get("with_genres"), tv.get("first_air_date_year")]).toEqual(["28", "2026", null, "2026"]);
  });
  it("shows one film with its official trailers first, and where it runs in the visitor's country", async () => {
    const { body, cache } = await get<TitleDetail>("movie/1");
    expect(body.trailers.map((t) => t.id)).toEqual(["ccccccccccc", "bbbbbbbbbbb", "ddddddddddd"]);
    expect(body).toMatchObject({ minutes: 120, backdrop: "/b.jpg", about: "What happens.", cast: [{ name: "Somebody", as: "The hero" }], similar: [{ id: 4 }], where: { country: "KE", subscription: ["Showmax"] } });
    expect(JSON.stringify(body)).not.toContain("Apple TV");
    expect(cache).toContain("private");
    const before = calls.length;
    expect((await get<TitleDetail>("movie/1", KEY, "US")).body.where).toMatchObject({ country: "US", rent: ["Apple TV"] });
    expect(calls.length).toBe(before);
  });
  it("lists the episodes of a season, and what somebody plays in once each", async () => {
    expect((await get("tv/2/season/1")).body).toEqual({ episodes: [{ number: 1, name: "Pilot", date: "2026-10-01", rating: 8, still: "/s.jpg", about: "It starts." }] });
    expect((await get<Found>("person/3")).body.titles).toHaveLength(1);
  });
  it("sends a long token in the header and not in the address", async () => {
    const token = "e".repeat(200);
    await get("rows", token);
    expect(calls.every((c) => c.auth === `Bearer ${token}` && !c.url.search.includes(token))).toBe(true);
  });
  it("asks nobody about nonsense", async () => {
    for (const path of ["movie/abc", "movie/1/season/1", "tv/2/season/x", "search?q=a", "browse", "browse?movie=1,2", "", "nothing"]) expect((await get(path)).status, path).toBeGreaterThanOrEqual(400);
    expect(calls).toEqual([]);
    expect((await get("movie/404")).status).toBe(404);
  });
});

describe("series from TVmaze, without a key", () => {
  it("finds shows and people, but nothing for adults", async () => {
    const { body } = await get<Found>("search?q=maze", NONE);
    expect(body.source).toBe("tvmaze");
    expect(body.titles).toEqual([{ kind: "show", id: 7, title: "Maze", date: "2021-09-17", rating: 7.9, poster: "576/1440521.jpg", genres: ["Drama"] }]);
    expect(body.people.map((p) => p.name)).toEqual(["Known"]);
  });
  it("shows a series with its seasons and episodes as plain text", async () => {
    const { body } = await get<TitleDetail>("show/7", NONE);
    expect(body).toMatchObject({ about: "One & all.", on: "Netflix", minutes: 59, backdrop: "348/9.jpg", seasons: [{ id: 70, number: 1, name: "Season 1", episodes: 9 }] });
    expect((await get("show/7/season/70", NONE)).body).toEqual({ episodes: [{ number: 1, name: "One", date: "2021-09-17", minutes: 60, rating: 8.1, about: "First." }] });
  });
  it("takes the rows from our own guide", async () => {
    const day = new Date().toISOString().slice(0, 10);
    const e = { id: 7, show: "Maze", on: "Netflix", day, genres: ["Drama"], image: "medium_portrait/576/1440521.jpg", weight: 9, since: "2021-09-17", rating: 7.9 };
    vi.stubGlobal("fetch", async () => Response.json({ syncedAt: "", episodes: [e, { ...e, id: 8, show: "Big", weight: 99, day: "2026-12-01" }] }));
    const { body } = await get<Rows>("rows", NONE);
    expect(body.rows.map((r) => [r.id, r.list.map((t) => t.title)])).toEqual([["trending", ["Big", "Maze"]], ["today", ["Maze"]]]);
    expect(body.rows[1].list[0]).toEqual({ kind: "show", id: 7, title: "Maze", date: "2021-09-17", rating: 7.9, poster: "576/1440521.jpg", genres: ["Drama"] });
  });
  it("says that films need the key", async () => {
    expect(await get("movie/1", NONE)).toMatchObject({ status: 503, body: { error: "no_key" } });
    expect((await get("genres", NONE)).status).toBe(503);
  });
});

it("makes picture addresses for both sources", () => {
  expect(pictureUrl("/p.jpg", "poster")).toBe("https://image.tmdb.org/t/p/w500/p.jpg");
  expect(pictureUrl("/p.jpg", "original")).toBe("https://image.tmdb.org/t/p/original/p.jpg");
  expect(pictureUrl("576/1.jpg", "poster")).toBe("https://static.tvmaze.com/uploads/images/medium_portrait/576/1.jpg");
  expect(backdropSet("576/1.jpg")).toBeUndefined();
  expect(titleHref({ kind: "movie", id: 5 })).toBe("/title?movie=5");
});
