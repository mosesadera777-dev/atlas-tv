import type { Episode, Found, Genres, PersonCard, Rows, Season, Sort, TitleCard } from "../src/lib/titles.ts";
import type { Kept } from "./titles.ts";
import { cached } from "./cache.ts";
import type { Env } from "./videos.ts";
import { answer, date, Refused, score, today } from "./source.ts";

/*
 * Films and series from Trakt. Its API may be used free of charge also by sites with advertisements, without any further
 * agreement (https://developer.trakt.tv/docs/api-use-policy). What it asks for: the sentence on the page About, answers
 * and pictures are kept and not fetched again and again, and no copy of its catalogue goes anywhere else.
 *
 * Titles keep the numbers of TMDB, which Trakt knows too, so all our addresses stay as they are whichever source answers.
 */

interface Images {
  fanart?: string[];
  poster?: string[];
  headshot?: string[];
  screenshot?: string[];
}
interface RawTitle {
  title: string;
  year?: number | null;
  ids: { trakt: number; tmdb?: number | null };
  images?: Images;
  tagline?: string;
  overview?: string;
  released?: string | null;
  first_aired?: string | null;
  runtime?: number | null;
  status?: string;
  rating?: number;
  votes?: number;
  trailer?: string | null;
  genres?: string[];
  network?: string | null;
}
type Kind = "movie" | "tv";
interface Entry {
  type?: string;
  movie?: RawTitle;
  show?: RawTitle;
  person?: { name: string; ids: { trakt: number }; images?: Images; known_for_department?: string | null };
  revenue?: number;
}
interface People {
  cast?: { person: { name: string; images?: Images }; character?: string; characters?: string[]; images?: Images; movie?: RawTitle; show?: RawTitle }[];
}
/** What Trakt calls the two kinds. */
const WORD = { movie: ["movie", "movies"], tv: ["show", "shows"] } as const;

const trakt = <T>(key: string, path: string, fields: Record<string, string> = {}, seconds = 3600): Promise<T> =>
  answer(`https://api.trakt.tv/${path}?${new URLSearchParams({ extended: "full", ...fields })}`, { headers: { "Content-Type": "application/json", "User-Agent": "tv-guide/1.0", "trakt-api-version": "2", "trakt-api-key": key } }, seconds);

/** "walter-r2.trakt.tv/images/movies/000/012/601/posters/thumb/e0d9dd35c5.jpg.webp" */
const PICTURE = /^(?:https:\/\/)?(walter(?:-r2)?|media)\.trakt\.tv\/images\/((?:movies|shows|seasons|episodes|people)\/[\w/-]+\/[\w-]+\.(?:jpg|png)(?:\.webp)?)$/;
const picture = (urls: string[] | undefined) => {
  const [, host, path] = PICTURE.exec(urls?.[0] ?? "") ?? [];
  return path && !path.includes("//") ? `/api/titles/picture/${host}/${path}` : undefined;
};
/** Trakt wants its pictures loaded once and then kept, not linked. So they come through here. */
export async function traktPicture(path: string, ctx: ExecutionContext): Promise<Response> {
  const [host, ...rest] = path.split("/");
  const url = `https://${host}.trakt.tv/images/${rest.join("/")}`;
  if (!PICTURE.test(url) || url.length > 200) return Response.json({ error: "not_found" }, { status: 404 });
  const at = new Request(`https://cache.atlas-tv.internal/trakt/${path}`);
  const old = await caches.default.match(at);
  if (old) return old as unknown as Response;
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000), cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 30 * 86_400, "300-599": 300 } } } as RequestInit).catch(() => null);
  const type = res?.headers.get("Content-Type") ?? "";
  if (!res?.ok || !/^image\/(webp|jpeg|png)$/.test(type)) return new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=300" } });
  const kept = new Response(res.body, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=2592000", "X-Content-Type-Options": "nosniff" } });
  ctx.waitUntil(caches.default.put(at, kept.clone()));
  return kept;
}

/** "science-fiction" becomes "Science Fiction" */
const genreName = (slug: string) => slug.replaceAll("-", " ").replace(/\b\p{L}/gu, (l) => l.toUpperCase());
function card(kind: Kind, raw: RawTitle | undefined): TitleCard[] {
  if (!raw?.title || !raw.ids.tmdb) return [];
  const poster = picture(raw.images?.poster);
  const day = date((raw.released ?? raw.first_aired)?.slice(0, 10));
  return [{ kind, id: raw.ids.tmdb, title: raw.title, ...(day.date ? day : raw.year && { date: String(raw.year) }), ...((raw.votes ?? 0) >= 5 && score(raw.rating)), ...(poster && { poster }), genres: (raw.genres ?? []).map(genreName) }];
}
const cards = (list: Entry[]) => list.flatMap((e) => (e.movie ? card("movie", e.movie) : card("tv", e.show)));
const once = (list: TitleCard[]) => [...new Map(list.map((t) => [t.kind + t.id, t])).values()];

/** Whether the key works. Without this, a wrong key would take the page down instead of leaving it to the next source. */
const check = (key: string): Promise<TraktState> =>
  trakt<Entry[]>(key, "movies/boxoffice").then(
    (l) => (Array.isArray(l) ? "works" : "unexpected answer"),
    trouble
  );
const trouble = (e: unknown): TraktState => (e instanceof Refused && e.status ? `refused with ${e.status}${e.limit ? `: ${e.limit}` : ""}` : "no answer");
/** "works", or in a few words why not. Shown at /api/titles/source, so it must never hold the key. */
export type TraktState = string;

export async function traktRows(key: string): Promise<Rows> {
  const list = (path: string, fields: Record<string, string> = {}) => trakt<Entry[]>(key, path, { limit: "20", ...fields });
  const day = today();
  // All or nothing: with a part of them, the page would have holes that the next source does not have.
  const [boxoffice, movies, series, upcoming] = await Promise.all([
    list("movies/boxoffice").then((l) => l.flatMap((e) => card("movie", e.movie).map((t) => ({ ...t, ...(e.revenue && { earned: e.revenue }) })))),
    list("movies/trending").then(cards),
    list("shows/trending").then(cards),
    list("movies/anticipated", { limit: "40" }).then((l) => cards(l).filter((t) => !t.date || t.date > day).slice(0, 20)),
  ]);
  return {
    source: "trakt",
    rows: [
      { id: "boxoffice" as const, list: boxoffice },
      { id: "trending" as const, list: movies },
      { id: "series" as const, list: series },
      { id: "upcoming" as const, list: upcoming },
    ].filter((r) => r.list.length > 0),
  };
}
export async function traktSearch(key: string, words: string, page: number): Promise<Found> {
  // These have a meaning in their search.
  const query = words.replace(/[+\-&|!(){}[\]^"~*?:/\\]+/g, " ").trim();
  if (!query) return { source: "trakt", titles: [], people: [], more: false };
  const exact = (type: string) => (page > 1 ? [] : trakt<Entry[]>(key, `search/${type}/exact`, { query, limit: "3" }, 600).catch(() => []));
  const [films, shows, wide, people] = await Promise.all([
    exact("movie"),
    exact("show"),
    trakt<Entry[]>(key, "search/movie,show", { query, page: String(page), limit: "30" }, 600),
    page > 1 ? [] : trakt<Entry[]>(key, "search/person", { query, limit: "4" }, 600).catch(() => []),
  ]);
  return {
    source: "trakt",
    titles: once(cards([...films, ...shows, ...wide])),
    people: people.flatMap(({ person: p }): PersonCard[] => {
      const photo = picture(p?.images?.headshot);
      return p && photo ? [{ kind: "person", id: p.ids.trakt, name: p.name, photo, ...(p.known_for_department && { known: genreName(p.known_for_department) }) }] : [];
    }),
    more: wide.length === 30,
  };
}
export async function traktGenres(key: string): Promise<Genres> {
  const [movie, tv] = await Promise.all((["movies", "shows"] as const).map((kind) => trakt<{ name: string; slug: string }[]>(key, `genres/${kind}`, {}, 86_400)));
  const read = (list: typeof movie) => list.filter((g) => g.slug !== "none").map((g) => ({ id: g.slug, name: genreName(g.slug) }));
  return { movie: read(movie), tv: read(tv) };
}
export async function traktBrowse(key: string, ask: { movie?: string; tv?: string; sort: Sort; year?: string; page: number }): Promise<Found> {
  const kinds = (["movie", "tv"] as const).filter((k) => ask[k]);
  const pages = await Promise.all(
    kinds.map((k) => trakt<RawTitle[]>(key, `${WORD[k][1]}/popular`, { page: String(ask.page), limit: "20", ...(ask[k] !== "any" && { genres: ask[k]! }), ...(ask.year && { years: ask.year }) }))
  );
  const lists = pages.map((p, i) => p.flatMap((raw) => card(kinds[i], raw)));
  // One of each in turn, as both lists begin with the best known.
  const titles = Array.from({ length: 20 }, (_, i) => lists.flatMap((l) => l[i] ?? [])).flat();
  return { source: "trakt", titles, people: [], more: pages.some((p) => p.length === 20) };
}

async function find(key: string, kind: Kind, id: number): Promise<RawTitle> {
  const [word] = WORD[kind];
  const raw = (await trakt<Entry[]>(key, `search/tmdb/${id}`, { type: word })).find((e) => e.type === word)?.[word];
  if (!raw) throw new Refused(404);
  return raw;
}
const wide = (raw: RawTitle) => picture(raw.images?.fanart?.map((u) => u.replace("/fanarts/medium/", "/fanarts/full/")));
export async function traktPictureOf(key: string, kind: Kind, id: number, which: "poster" | "backdrop"): Promise<string | undefined> {
  const raw = await find(key, kind, id);
  return which === "poster" ? picture(raw.images?.poster) : wide(raw);
}
const video = (url: string | null | undefined) => /^https?:\/\/(?:www\.)?youtube\.com\/watch\?v=([\w-]{11})$/.exec(url ?? "")?.[1];
export async function traktTitle(key: string, kind: Kind, id: number): Promise<Kept> {
  const raw = await find(key, kind, id);
  const at = `${WORD[kind][1]}/${raw.ids.trakt}`;
  // The page is still good without one of these.
  const [people, related, seasons] = await Promise.all([
    trakt<People>(key, `${at}/people`).catch((): People => ({})),
    trakt<RawTitle[]>(key, `${at}/related`, { limit: "18" }).catch(() => []),
    kind === "tv" ? trakt<{ number: number; title?: string | null; episode_count?: number; first_aired?: string | null }[]>(key, `${at}/seasons`).catch(() => []) : [],
  ]);
  const [base] = card(kind, raw);
  if (!base) throw new Refused(404);
  const backdrop = wide(raw);
  const trailer = video(raw.trailer);
  return {
    ...base,
    ...(raw.overview && { about: raw.overview }),
    ...(raw.tagline && { tagline: raw.tagline }),
    ...(raw.runtime && { minutes: raw.runtime }),
    ...(backdrop && { backdrop }),
    ...(raw.status && { status: raw.status.charAt(0).toUpperCase() + raw.status.slice(1) }),
    ...(raw.network && { on: raw.network }),
    trailers: trailer ? [{ id: trailer, name: "Trailer" }] : [],
    cast: (people.cast ?? []).slice(0, 18).map((c) => {
      const photo = picture(c.person.images?.headshot);
      const as = c.characters?.join(", ") || c.character;
      return { name: c.person.name, ...(as && { as }), ...(photo && { photo }) };
    }),
    similar: related.flatMap((r) => card(kind, r)),
    seasons: seasons
      .map((s): Season => ({ id: s.number, number: s.number, name: s.title || (s.number === 0 ? "Specials" : `Season ${s.number}`), ...(s.episode_count && { episodes: s.episode_count }), ...date(s.first_aired?.slice(0, 10)) }))
      .sort((a, b) => Number(a.number === 0) - Number(b.number === 0) || a.number - b.number),
    everywhere: {},
  };
}
export async function traktSeason(key: string, id: number, season: number): Promise<Episode[]> {
  const show = await find(key, "tv", id);
  const raw = await trakt<{ number: number; title?: string | null; first_aired?: string | null; runtime?: number | null; rating?: number; votes?: number; overview?: string | null; images?: Images }[]>(key, `shows/${show.ids.trakt}/seasons/${season}`);
  return raw.map((e) => {
    const still = picture(e.images?.screenshot);
    return { number: e.number, name: e.title || `Episode ${e.number}`, ...date(e.first_aired?.slice(0, 10)), ...(e.runtime && { minutes: e.runtime }), ...(e.votes && score(e.rating)), ...(still && { still }), ...(e.overview && { about: e.overview }) };
  });
}
export async function traktPerson(key: string, id: number): Promise<Found> {
  const [films, shows] = await Promise.all([trakt<People>(key, `people/${id}/movies`), trakt<People>(key, `people/${id}/shows`).catch((): People => ({}))]);
  const all = [...(films.cast ?? []), ...(shows.cast ?? [])].sort((a, b) => ((b.movie ?? b.show)?.votes ?? 0) - ((a.movie ?? a.show)?.votes ?? 0));
  return { source: "trakt", titles: once(all.flatMap((c) => cards([c as Entry]))).slice(0, 60), people: [], more: false };
}

const stateName = async (key: string) => {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)));
  return `trakt-state/${[...hash.slice(0, 6)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
};
/** Leaves Trakt alone for five minutes, after it refused something. */
export async function pauseTrakt(key: string, e: unknown): Promise<void> {
  await caches.default.put(new Request(`https://cache.atlas-tv.internal/${await stateName(key)}`), Response.json({ state: trouble(e) }, { headers: { "Cache-Control": "public, max-age=300" } }) as never);
}
/** The key, if there is one and it works, and how it stands. Asked again every five minutes. */
export async function traktKey(env: Env, ctx: ExecutionContext): Promise<{ key?: string; state: TraktState }> {
  const key = env.TRAKT_CLIENT_ID?.trim();
  if (!key) return { state: "no key" };
  // A new key is tried at once, not after five minutes. Only a hash of it is part of the name.
  const { state } = (await cached(await stateName(key), 300, ctx, async () => ({ state: await check(key) })))!;
  if (state !== "works") console.warn(`titles: Trakt: ${state}. The next source takes over.`);
  return { state, ...(state === "works" && { key }) };
}
