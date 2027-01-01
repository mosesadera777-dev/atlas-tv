import { withBase } from "../src/config/site.ts";
import type { Guide } from "../src/lib/new-episodes.ts";
import { pictureUrl, SORTS, type Episode, type Found, type Genres, type PersonCard, type Row, type Rows, type Season, type Sort, type Source, type TitleCard, type TitleDetail, type Where } from "../src/lib/titles.ts";
import { cached } from "./cache.ts";
import { guide } from "./lists.ts";
import { answer, date, Refused, score, today } from "./source.ts";
import { streamTitle } from "./streaming.ts";
import { ALL_LISTS, pauseTrakt, traktBrowse, traktGenres, traktKey, traktPage, traktPerson, traktPicture, traktPictureOf, traktRows, traktSearch, traktSeason } from "./trakt.ts";
import type { Env } from "./videos.ts";

/*
 * Details of films and series: from TMDB with TMDB_API_KEY, else from Trakt with TRAKT_CLIENT_ID, else series from
 * TVmaze. TMDB answers at once, Trakt often lets our server wait, so while there is TMDB, Trakt is only asked for its
 * lists, ahead of time. Only TMDB forbids advertisements. A key goes from here to its owner and nowhere else: not into an answer, an address that visitors see, or a log.
 *
 *   /api/titles/rows                       box office, trending, airing today, upcoming
 *   /api/titles/picture/of/<movie|tv>/ID   sends the browser to the poster of a title
 *   /api/titles/picture/...                pictures of Trakt, which must be kept and not linked
 *   /api/titles/genres                     genres of films and of series
 *   /api/titles/search?q=&page=            films, series and people
 *   /api/titles/browse?movie=&tv=&sort=&year=&page=   by genre ("any" or a number)
 *   /api/titles/<movie|tv|show>/ID         everything about one title
 *   /api/titles/stream/ID                  one title from the lists of the streaming services
 *   /api/titles/<tv|show>/ID/season/SEASON its episodes
 *   /api/titles/<person|actor>/ID          what somebody plays in
 */

type Fields = Record<string, string>;

const tmdb = <T>(key: string, path: string, fields: Fields = {}, seconds = 3600): Promise<T> => {
  // TMDB gives out two kinds: a long token for the header, and a short key for the address.
  const token = key.length > 40;
  const query = new URLSearchParams({ language: "en-US", ...fields, ...(!token && { api_key: key }) });
  return answer(`https://api.themoviedb.org/3/${path}?${query}`, { headers: { Accept: "application/json", ...(token && { Authorization: `Bearer ${key}` }) } }, seconds);
};
const maze = <T>(path: string, seconds = 3600): Promise<T> => answer(`https://api.tvmaze.com/${path}`, { headers: { Accept: "application/json" } }, seconds);


// ---- TMDB

interface RawTitle {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  poster_path?: string | null;
  profile_path?: string | null;
  genre_ids?: number[];
  known_for?: RawTitle[];
}
interface Page {
  results: RawTitle[];
  page: number;
  total_pages: number;
}
interface RawDetail extends RawTitle {
  overview?: string;
  tagline?: string;
  runtime?: number;
  episode_run_time?: number[];
  backdrop_path?: string | null;
  status?: string;
  networks?: { name: string }[];
  genres?: { name: string }[];
  seasons?: { season_number: number; name: string; episode_count: number; air_date?: string | null }[];
  videos?: { results: { key: string; site: string; type: string; official: boolean; name: string; published_at: string; iso_639_1?: string }[] };
  original_language?: string;
  credits?: { cast: { name: string; character?: string; profile_path?: string | null }[] };
  recommendations?: Page;
  "watch/providers"?: { results: Record<string, { link?: string } & Partial<Record<"flatrate" | "free" | "ads" | "rent" | "buy", { provider_name: string }[]>>> };
}

/** One vote is no rating. Single episodes get few. */
const voted = (r: { vote_average?: number; vote_count?: number }, least = 5) => ((r.vote_count ?? 0) >= least ? score(r.vote_average) : {});

const genres = (key: string, ctx: ExecutionContext) =>
  cached<Genres>("titles/genres", 86_400, ctx, async () => {
    const [movie, tv] = await Promise.all((["movie", "tv"] as const).map((kind) => tmdb<{ genres: Genres["movie"] }>(key, `genre/${kind}/list`, {}, 86_400)));
    return { movie: movie.genres, tv: tv.genres };
  }) as Promise<Genres>;

function reader(list: Genres) {
  const names = { movie: new Map(list.movie.map((g) => [g.id, g.name])), tv: new Map(list.tv.map((g) => [g.id, g.name])) };
  return (raw: RawTitle, as?: "movie" | "tv"): TitleCard[] => {
    const kind = as ?? raw.media_type;
    const title = raw.title ?? raw.name;
    if ((kind !== "movie" && kind !== "tv") || !title) return [];
    return [{ kind, id: raw.id, title, ...date(raw.release_date ?? raw.first_air_date), ...voted(raw), ...(raw.poster_path && { poster: raw.poster_path }), genres: (raw.genre_ids ?? []).flatMap((id) => names[kind].get(id) ?? []) }];
  };
}

async function tmdbRows(key: string, ctx: ExecutionContext): Promise<Rows> {
  const read = reader(await genres(key, ctx));
  const ask = async (path: string, as?: "movie" | "tv") => (await tmdb<Page>(key, path)).results.flatMap((r) => read(r, as));
  const day = today();
  // Their list of upcoming films is mostly made of films that came out elsewhere before. The most wanted ones fill it up.
  const next = async () => {
    const lists = await Promise.allSettled([
      ...["1", "2"].map((page) => tmdb<Page>(key, "movie/upcoming", { region: "US", page })),
      tmdb<Page>(key, "discover/movie", { "primary_release_date.gte": new Date(Date.now() + 86_400_000).toISOString().slice(0, 10), sort_by: "popularity.desc", include_adult: "false" }),
    ]);
    const all = lists.flatMap((l) => (l.status === "fulfilled" ? l.value.results : [])).filter((r) => r.release_date && r.release_date > day);
    const once = [...new Map(all.map((r) => [r.id, r])).values()];
    return once.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0)).slice(0, 20).sort((a, b) => a.release_date!.localeCompare(b.release_date!)).flatMap((r) => read(r, "movie"));
  };
  // One list that fails does not take the others with it.
  const lists = await Promise.allSettled([ask("trending/all/week"), ask("movie/now_playing", "movie"), ask("tv/airing_today", "tv"), next(), ask("trending/tv/week", "tv")]);
  if (lists.every((l) => l.status === "rejected")) throw (lists[0] as PromiseRejectedResult).reason;
  const [trending, theaters, airing, upcoming, series] = lists.map((l) => (l.status === "fulfilled" ? l.value : []));
  return {
    source: "tmdb",
    rows: [
      { id: "theaters" as const, list: theaters },
      { id: "series" as const, list: series },
      { id: "trending" as const, list: trending },
      { id: "today" as const, list: airing },
      { id: "upcoming" as const, list: upcoming },
    ].filter((r) => r.list.length > 0),
  };
}
async function tmdbSearch(key: string, ctx: ExecutionContext, query: string, page: number): Promise<Found> {
  const [list, found] = await Promise.all([genres(key, ctx), tmdb<Page>(key, "search/multi", { query, page: String(page), include_adult: "false" }, 600)]);
  const read = reader(list);
  const people = found.results
    .filter((r) => r.media_type === "person" && r.name)
    .map((r): PersonCard => ({ kind: "person", id: r.id, name: r.name!, ...(r.profile_path && { photo: r.profile_path }), known: (r.known_for ?? []).flatMap((k) => k.title ?? k.name ?? []).slice(0, 3).join(", ") }));
  return { source: "tmdb", titles: found.results.flatMap((r) => read(r)), people, more: found.page < Math.min(found.total_pages, LAST_PAGE) };
}
const ORDER: Record<Sort, [movie: string, tv: string]> = {
  popular: ["popularity.desc", "popularity.desc"],
  newest: ["primary_release_date.desc", "first_air_date.desc"],
  rating: ["vote_average.desc", "vote_average.desc"],
  "a-z": ["title.asc", "name.asc"],
};
async function tmdbBrowse(key: string, ctx: ExecutionContext, ask: { movie?: string; tv?: string; sort: Sort; year?: string; page: number }): Promise<Found> {
  const read = reader(await genres(key, ctx));
  const kinds = (["movie", "tv"] as const).filter((k) => ask[k]);
  const pages = await Promise.all(
    kinds.map((k) =>
      tmdb<Page>(key, `discover/${k}`, {
        page: String(ask.page),
        include_adult: "false",
        sort_by: ORDER[ask.sort][k === "movie" ? 0 : 1],
        ...(ask[k] !== "any" && { with_genres: ask[k]! }),
        ...(ask.year && { [k === "movie" ? "primary_release_year" : "first_air_date_year"]: ask.year }),
        // Without a few votes, the best rated and the first of the alphabet are titles that nobody knows.
        "vote_count.gte": { popular: "0", newest: "5", rating: "300", "a-z": "50" }[ask.sort],
        ...(ask.sort === "newest" && { [k === "movie" ? "primary_release_date.lte" : "first_air_date.lte"]: today() }),
      })
    )
  );
  const all = pages.flatMap((p, i) => p.results.map((raw) => ({ raw, card: read(raw, kinds[i])[0] }))).filter((x) => x.card);
  const by: Record<Sort, (a: (typeof all)[0], b: (typeof all)[0]) => number> = {
    popular: (a, b) => (b.raw.popularity ?? 0) - (a.raw.popularity ?? 0),
    newest: (a, b) => (b.card.date ?? "").localeCompare(a.card.date ?? ""),
    rating: (a, b) => (b.card.rating ?? 0) - (a.card.rating ?? 0),
    "a-z": (a, b) => a.card.title.localeCompare(b.card.title),
  };
  if (kinds.length > 1) all.sort(by[ask.sort]);
  return { source: "tmdb", titles: all.map((x) => x.card), people: [], more: pages.some((p) => p.page < Math.min(p.total_pages, LAST_PAGE)) };
}

const TRAILER = ["Trailer", "Teaser"];
/** What is kept at the edge holds every country; the visitor gets only their own. */
export type Kept = Omit<TitleDetail, "where"> & { everywhere: Record<string, Omit<Where, "country">> };
async function tmdbTitle(key: string, ctx: ExecutionContext, kind: "movie" | "tv", id: number): Promise<Kept> {
  const [list, raw] = await Promise.all([
    genres(key, ctx),
    // Four questions in one: /videos, /credits, /recommendations and where it can be watched.
    tmdb<RawDetail>(key, `${kind}/${id}`, { append_to_response: "videos,credits,recommendations,watch/providers", include_video_language: "en,null,hi,es,fr,ko,ja,tr,de,it,pt,zh,ar,ru,sw" }),
  ]);
  const read = reader(list);
  const clips = (raw.videos?.results ?? []).filter((v) => v.site === "YouTube" && TRAILER.includes(v.type) && /^[\w-]{11}$/.test(v.key));
  const official = clips.filter((v) => v.official);
  // English first, then the language of the film itself, then dubbed ones.
  const far = (language?: string) => (language === "en" ? 0 : language === raw.original_language ? 1 : 2);
  const names = (l?: { provider_name: string }[]) => (l ?? []).map((p) => p.provider_name).slice(0, 8);
  const minutes = raw.runtime || raw.episode_run_time?.[0];
  return {
    ...read(raw, kind)[0],
    genres: (raw.genres ?? []).map((g) => g.name),
    ...(raw.overview && { about: raw.overview }),
    ...(raw.tagline && { tagline: raw.tagline }),
    ...(minutes && { minutes }),
    ...(raw.backdrop_path && { backdrop: raw.backdrop_path }),
    ...(raw.status && { status: raw.status }),
    ...(raw.networks?.[0] && { on: raw.networks[0].name }),
    trailers: (official.length ? official : clips)
      .sort((a, b) => far(a.iso_639_1) - far(b.iso_639_1) || TRAILER.indexOf(a.type) - TRAILER.indexOf(b.type) || b.published_at.localeCompare(a.published_at))
      .slice(0, 4)
      .map((v) => ({ id: v.key, name: v.name })),
    cast: (raw.credits?.cast ?? []).slice(0, 18).map((c) => ({ name: c.name, ...(c.character && { as: c.character }), ...(c.profile_path && { photo: c.profile_path }) })),
    similar: (raw.recommendations?.results ?? []).flatMap((r) => read(r, r.media_type ? undefined : kind)).slice(0, 18),
    seasons: (raw.seasons ?? []).map((s): Season => ({ id: s.season_number, number: s.season_number, name: s.name, episodes: s.episode_count, ...date(s.air_date) })).sort((a, b) => Number(a.number === 0) - Number(b.number === 0) || a.number - b.number),
    everywhere: Object.fromEntries(Object.entries(raw["watch/providers"]?.results ?? {}).map(([c, p]) => [c, { free: [...new Set([...names(p.free), ...names(p.ads)])].map((n) => (/^(kanopy|hoopla)$/i.test(n) ? `${n} (with a library card)` : n)), subscription: names(p.flatrate), rent: [...new Set([...names(p.rent), ...names(p.buy)])], ...(p.link?.startsWith("https://www.themoviedb.org/") && { link: p.link }) }])),
  };
}
/** What TMDB, from JustWatch, knows to be free in a country. It covers more countries than the lists of streaming.ts, but does not say in a list where. */
export async function freeAtTmdb(env: Env, ctx: ExecutionContext, country: string): Promise<{ films: TitleCard[]; series: TitleCard[] } | null> {
  const key = env.TMDB_API_KEY?.trim();
  if (!key) return null;
  return cached(`titles-6/free/${country}`, 86_400, ctx, async () => {
    const list = await genres(key, ctx);
    const read = reader(list);
    const ask = (kind: "movie" | "tv", page: number) => tmdb<Page>(key, `discover/${kind}`, { watch_region: country, with_watch_monetization_types: "free|ads", sort_by: "popularity.desc", include_adult: "false", page: String(page) });
    const [one, two, tv] = await Promise.all([ask("movie", 1), ask("movie", 2), ask("tv", 1)]);
    const films = [...one.results, ...two.results].flatMap((r) => read(r, "movie"));
    return { films: [...new Map(films.map((t) => [t.id, t])).values()], series: tv.results.flatMap((r) => read(r, "tv")) };
  }).catch(() => null);
}
async function tmdbSeason(key: string, id: number, season: number): Promise<Episode[]> {
  const raw = await tmdb<{ episodes: { episode_number: number; name: string; air_date?: string | null; runtime?: number | null; vote_average?: number; vote_count?: number; still_path?: string | null; overview?: string }[] }>(key, `tv/${id}/season/${season}`);
  return raw.episodes.map((e) => ({ number: e.episode_number, name: e.name, ...date(e.air_date), ...(e.runtime && { minutes: e.runtime }), ...voted(e, 1), ...(e.still_path && { still: e.still_path }), ...(e.overview && { about: e.overview }) }));
}
async function tmdbPerson(key: string, ctx: ExecutionContext, id: number): Promise<Found> {
  const [list, raw] = await Promise.all([genres(key, ctx), tmdb<{ cast: RawTitle[] }>(key, `person/${id}/combined_credits`)]);
  const read = reader(list);
  const once = new Map(raw.cast.map((r) => [`${r.media_type}${r.id}`, r]));
  return { source: "tmdb", titles: [...once.values()].sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0)).slice(0, 60).flatMap((r) => read(r)), people: [], more: false };
}

// ---- TVmaze

interface MazeImage {
  medium: string;
}
interface MazeShow {
  id: number;
  name: string;
  premiered: string | null;
  rating: { average: number | null };
  image: MazeImage | null;
  genres: string[];
  summary: string | null;
  runtime: number | null;
  averageRuntime: number | null;
  status: string;
  weight: number;
  network: { name: string } | null;
  webChannel: { name: string } | null;
  _embedded?: {
    cast: { person: { name: string; image: MazeImage | null }; character: { name: string } }[];
    seasons: { id: number; number: number; name: string; episodeOrder: number | null; premiereDate: string | null }[];
    images: { type: string | null; resolutions: { original: { url: string; width: number } } }[];
  };
}
/** Their texts are HTML. Only the words are used. */
const text = (html: string) =>
  html
    .replace(/<\/?(b|i|em|strong|a|span)\b[^>]*>/gi, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(amp|quot|#39|nbsp|lt|gt);/g, (_, e: string) => ({ amp: "&", quot: '"', "#39": "'", nbsp: " ", lt: "<", gt: ">" })[e]!)
    .replace(/\s+/g, " ")
    .trim();
/** ".../uploads/images/medium_portrait/576/1440521.jpg" is picture "576/1440521.jpg". */
const mazePicture = (url: string | undefined) => /\/uploads\/images\/[a-z_]+\/(\d+\/\d+\.\w{3,4})$/.exec(url ?? "")?.[1];
const mazeCard = (s: MazeShow): TitleCard => ({ kind: "show", id: s.id, title: s.name, ...date(s.premiered), ...score(s.rating.average), ...(mazePicture(s.image?.medium) && { poster: mazePicture(s.image?.medium) }), genres: s.genres });

export function mazeEpisodeCard(e: Guide["episodes"][0]): TitleCard {
  const poster = mazePicture(`/uploads/images/${e.image}`);
  return { kind: "show", id: e.id, title: e.show, ...date(e.since), ...score(e.rating), genres: e.genres, ...(poster && { poster }) };
}
async function mazeRows(ctx: ExecutionContext): Promise<Rows> {
  const list = await guide(ctx);
  if (!list) throw new Refused(0);
  const cards = (episodes: Guide["episodes"]) => [...new Map(episodes.map((e) => [e.id, e])).values()].sort((a, b) => b.weight - a.weight).slice(0, 20).map(mazeEpisodeCard);
  return {
    source: "tvmaze",
    rows: [
      { id: "trending" as const, list: cards(list.episodes) },
      { id: "today" as const, list: cards(list.episodes.filter((e) => e.day === today())) },
    ].filter((r) => r.list.length > 0),
  };
}
const ORDER_OF_ROWS: Row["id"][] = ["boxoffice", "theaters", "series", "trending", "today", "upcoming"];
/** The lists of Trakt, as far as there are any, and the rest from the next source. What is on today, Trakt does not say. */
async function rowsOf(key: string | undefined, env: Env, ctx: ExecutionContext): Promise<Rows> {
  const first = await traktRows(env);
  const whole = first.length === ALL_LISTS;
  const rest = await (key && !whole ? tmdbRows(key, ctx) : mazeRows(ctx)).catch((e) => {
    if (!first.length) throw e;
    return { source: "trakt" as const, rows: [] };
  });
  // At TVmaze "trending" are series too, so with the series of Trakt there is no need for them.
  const others = rest.rows.filter((r) => !first.some((f) => f.id === r.id || (f.id === "series" && r.id === "trending" && rest.source === "tvmaze")));
  if (key) {
    // The pictures of TMDB come straight from its own server, so they are quicker.
    const known = new Map(rest.rows.flatMap((r) => r.list.map((t) => [`${t.kind}/${t.id}`, t.poster])));
    for (const r of first) r.list = r.list.map((t) => ({ ...t, poster: known.get(`${t.kind}/${t.id}`) ?? `/api/titles/picture/of/${t.kind}/${t.id}` }));
  }
  return { source: whole ? "trakt" : rest.source, rows: [...first, ...others].sort((a, b) => ORDER_OF_ROWS.indexOf(a.id) - ORDER_OF_ROWS.indexOf(b.id)) };
}
async function mazeSearch(query: string): Promise<Found> {
  const q = new URLSearchParams({ q: query });
  const [shows, people] = await Promise.all([
    maze<{ show: MazeShow }[]>(`search/shows?${q}`, 600),
    maze<{ person: { id: number; name: string; image: MazeImage | null; country: { name: string } | null } }[]>(`search/people?${q}`, 600).catch(() => []),
  ]);
  return {
    source: "tvmaze",
    titles: shows.filter((s) => !s.show.genres.includes("Adult")).map((s) => mazeCard(s.show)),
    people: people.filter((p) => p.person.image).slice(0, 4).map(({ person: p }) => ({ kind: "actor", id: p.id, name: p.name, photo: mazePicture(p.image?.medium), ...(p.country && { known: p.country.name }) })),
    more: false,
  };
}
/** TVmaze knows no films. While Trakt refuses, at least those of its lists can be found. */
async function fallbackSearch(query: string, env: Env): Promise<Found> {
  const [found, rows] = await Promise.all([mazeSearch(query), traktRows(env).catch(() => [])]);
  const films = rows.flatMap((r) => r.list).filter((t) => t.kind === "movie" && t.title.toLowerCase().includes(query));
  return { ...found, titles: [...new Map(films.map((t) => [t.id, t])).values(), ...found.titles] };
}
async function mazeTitle(id: number): Promise<Kept> {
  const s = await maze<MazeShow>(`shows/${id}?embed[]=cast&embed[]=seasons&embed[]=images`);
  const { cast = [], seasons = [], images = [] } = s._embedded ?? {};
  const wide = images.filter((i) => i.type === "background" && i.resolutions.original.width >= 1200)[0];
  const minutes = s.runtime ?? s.averageRuntime;
  const on = s.network?.name ?? s.webChannel?.name;
  const backdrop = mazePicture(wide?.resolutions.original.url);
  return {
    ...mazeCard(s),
    ...(s.summary && { about: text(s.summary) }),
    ...(minutes && { minutes }),
    ...(backdrop && { backdrop }),
    status: s.status,
    ...(on && { on }),
    trailers: [],
    cast: cast.slice(0, 18).map((c) => ({ name: c.person.name, as: c.character.name, ...(mazePicture(c.person.image?.medium) && { photo: mazePicture(c.person.image?.medium) }) })),
    similar: [],
    seasons: seasons.map((n): Season => ({ id: n.id, number: n.number, name: n.number > 1000 ? String(n.number) : `Season ${n.number}`, ...(n.episodeOrder && { episodes: n.episodeOrder }), ...date(n.premiereDate) })),
    everywhere: {},
  };
}
async function mazeSeason(season: number): Promise<Episode[]> {
  const raw = await maze<{ number: number | null; name: string; airdate: string | null; runtime: number | null; rating: { average: number | null }; image: MazeImage | null; summary: string | null }[]>(`seasons/${season}/episodes`);
  return raw.map((e) => ({ ...(e.number && { number: e.number }), name: e.name, ...date(e.airdate), ...(e.runtime && { minutes: e.runtime }), ...score(e.rating.average), ...(mazePicture(e.image?.medium) && { still: mazePicture(e.image?.medium) }), ...(e.summary && { about: text(e.summary) }) }));
}
async function mazePerson(id: number): Promise<Found> {
  const raw = await maze<{ _embedded: { show: MazeShow } }[]>(`people/${id}/castcredits?embed=show`);
  const once = new Map(raw.map((c) => [c._embedded.show.id, c._embedded.show]));
  return { source: "tvmaze", titles: [...once.values()].filter((s) => !s.genres.includes("Adult")).sort((a, b) => b.weight - a.weight).slice(0, 60).map(mazeCard), people: [], more: false };
}

// ---- What visitors ask

/** TMDB answers no further. */
const LAST_PAGE = 500;
const HOUR = 3600;
const whole = (s: string | null | undefined, most = 1e9) => (s && /^\d{1,10}$/.test(s) && Number(s) <= most ? Number(s) : undefined);
const send = (body: unknown, seconds: number) => Response.json(body, { headers: { "Cache-Control": `public, max-age=${seconds}` } });
const problem = (error: string, status: number) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** Where the picture of "movie/238" or "tv/9" is. Nothing without a key, or when the source has none. */
export async function pictureOf(tmdbId: string, which: "poster" | "backdrop", env: Env, ctx: ExecutionContext): Promise<string | undefined> {
  const [kind, id] = tmdbId.split("/") as ["movie" | "tv", string];
  const { key: own } = await traktKey(env, ctx);
  const key = env.TMDB_API_KEY?.trim();
  try {
    if (!key) return await traktPictureOf(env, own, kind, Number(id), which);
    const path = (await tmdb<RawDetail>(key, `${kind}/${id}`))[which === "poster" ? "poster_path" : "backdrop_path"];
    return path ? pictureUrl(path, which === "poster" ? "poster" : "wide") : undefined;
  } catch {
    return undefined;
  }
}
/** Sends the browser to a picture that was found: to its source, or to the copy that our own Worker keeps. */
export const toPicture = (found: string, seconds: number) =>
  new Response(null, { status: 302, headers: { Location: found.startsWith("/api/") ? withBase(found) : found, "Cache-Control": `public, max-age=${seconds}` } });

export async function titles(parts: string[], query: URLSearchParams, env: Env, ctx: ExecutionContext, country: string, tried: Source[] = []): Promise<Response> {
  const [what, number, sub, last] = parts;
  const [, tmdbId] = /^picture\/of\/((?:movie|tv)\/\d{1,10})$/.exec(parts.join("/")) ?? [];
  if (tmdbId) {
    const to = await cached(`titles-6/poster/${tmdbId}`, 7 * 24 * HOUR, ctx, async () => (await pictureOf(tmdbId, "poster", env, ctx)) ?? null);
    return to ? toPicture(to, 604_800) : Response.json({ error: "not_found" }, { status: 404, headers: { "Cache-Control": "public, max-age=300" } });
  }
  if (what === "picture") return traktPicture(parts.slice(1).join("/"), ctx);
  const { key: client, now } = await traktKey(env, ctx);
  const tmdbKey = env.TMDB_API_KEY?.trim();
  const [source, next] = ([tmdbKey && "tmdb", client && "trakt", "tvmaze"] as const).filter((s): s is Source => !!s && !tried.includes(s));
  const key = source === "tmdb" ? tmdbKey : undefined;
  const own = source === "trakt" ? client : undefined;
  const id = whole(number);
  const page = whole(query.get("page") ?? "1", LAST_PAGE) || 1;
  // Kept for every visitor, so the source is asked once.
  const keep = <T>(seconds: number, name: string, make: () => Promise<T>) => cached(`titles-6/${source}/${name}`, seconds, ctx, make);
  try {
    if (what === "source") return send({ source, trakt: now.state, lists: now.lists, posters: now.posters, poster: now.poster }, 60);
    if (what === "rows") return send(await cached(`titles-6/rows/${key ? "tmdb" : ""}/${now.stamp}`, HOUR, ctx, () => rowsOf(key, env, ctx)), 900);
    if (what === "search") {
      const q = (query.get("q") ?? "").trim().replace(/\s+/g, " ").toLowerCase().slice(0, 80);
      if (q.length < 2) return problem("too_short", 400);
      return send(await keep(600, `search/${page}/${encodeURIComponent(q)}`, () => (own ? traktSearch(own, q, page) : key ? tmdbSearch(key, ctx, q, page) : fallbackSearch(q, env))), 600);
    }
    if (what === "stream" && id && !sub) {
      const found = await streamTitle(env, id, country);
      if (!found) return problem("not_found", 404);
      return Response.json({ ...found.detail, offersIn: found.country } satisfies TitleDetail, { headers: { "Cache-Control": "private, max-age=3600" } });
    }
    if (what === "actor" && id) return send(await keep(HOUR, `actor/${id}`, () => mazePerson(id)), HOUR);
    let kept: Kept | null = null;
    if (what === "show" && id) {
      if (!sub) kept = await keep(HOUR, `show/${id}`, () => mazeTitle(id));
      else if (sub === "season" && whole(last)) return send({ episodes: await keep(HOUR, `season/${whole(last)}`, () => mazeSeason(whole(last)!)) }, HOUR);
    } else if (["genres", "browse", "movie", "tv", "person"].includes(what)) {
      if (!own && !key) {
        if (!env.TRAKT_CLIENT_ID?.trim()) return problem("no_key", 503);
        // Trakt refuses at the moment.
        if (!id || sub || what === "person") throw new Refused(429);
        kept = await traktPage(env, ctx, undefined, what as "movie" | "tv", id);
      }
      if (what === "genres") return send(await (own ? keep(24 * HOUR, "genres", () => traktGenres(own)) : genres(key!, ctx)), 24 * HOUR);
      if (what === "browse") {
        const genre = (name: string) => (own ? /^[a-z][a-z-]{1,30}$/.exec(query.get(name) ?? "")?.[0] : query.get(name) === "any" ? "any" : whole(query.get(name))?.toString());
        const sort = SORTS.find((s) => s === query.get("sort")) ?? "popular";
        const year = /^(19|20)\d\d$/.exec(query.get("year") ?? "")?.[0];
        const ask = { movie: genre("movie"), tv: genre("tv"), sort, year, page };
        if (!ask.movie && !ask.tv) return problem("nothing_asked", 400);
        return send(await keep(HOUR, `browse/${Object.values(ask).join("/")}`, () => (own ? traktBrowse(own, ask) : tmdbBrowse(key!, ctx, ask))), HOUR);
      }
      if (what === "person" && id) return send(await keep(HOUR, `person/${id}`, () => (own ? traktPerson(own, id) : tmdbPerson(key!, ctx, id))), HOUR);
      if (kept) {
        // From the memory.
      } else if (id && !sub) kept = await keep(HOUR, `${what}/${id}`, () => (own ? traktPage(env, ctx, own, what as "movie" | "tv", id) : tmdbTitle(key!, ctx, what as "movie" | "tv", id)));
      else if (what === "tv" && id && sub === "season" && whole(last) !== undefined) return send({ episodes: await keep(HOUR, `tv/${id}/${whole(last)}`, () => (own ? traktSeason(own, id, whole(last)!) : tmdbSeason(key!, id, whole(last)!))) }, HOUR);
    }
    if (!kept) return problem("not_found", 404);
    const { everywhere, ...detail } = kept;
    const here = everywhere[country];
    // Differs by country, so only the visitor's own browser may keep it.
    return Response.json({ ...detail, ...(here && { where: { country, ...here } }) } satisfies TitleDetail, { headers: { "Cache-Control": "private, max-age=3600" } });
  } catch (error) {
    const status = error instanceof Refused ? error.status : -1;
    if (status === 404) return problem("not_found", 404);
    // Now the next source answers. Films and series have the same numbers there, people do not.
    if (own) await pauseTrakt(own, now, error);
    if ((next === "trakt" && ["search", "movie", "tv"].includes(what)) || (own && what === "search")) return titles(parts, query, env, ctx, country, [...tried, source]);
    console.warn(`titles ${what}: ${status === -1 ? "unexpected answer" : `refused with ${status}`}`);
    return status === 401 ? problem("bad_key", 503) : status === 429 ? problem("busy", 503) : problem("no_answer", 502);
  }
}
