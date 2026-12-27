import { servicesIn } from "../src/content/streaming.ts";
import { isAbout } from "../src/lib/box-office.ts";
import type { Film } from "../src/lib/cinema.ts";
import { SERVICES, type Arrival, type Edition, type Offer, type ServiceId } from "../src/lib/streaming.ts";
import type { TitleCard, TitleDetail } from "../src/lib/titles.ts";
import { guide, trailerList } from "./lists.ts";
import { mazeEpisodeCard } from "./titles.ts";
import type { Env } from "./videos.ts";

/*
 * What Netflix, HBO Max, Prime Video and others show, from the Streaming Availability API by Movie of the Night. Its free
 * plan may be used commercially (https://developers.movieofthenight.com/terms-and-conditions), with two limits that this
 * file keeps: 1,000 requests a month, and the data must not be published as a data set. So it stays in here, and must
 * never go to a branch on GitHub like our other lists.
 */

/** 31 days of 31 requests are 961. */
export const PER_DAY = 31;
const FRESH_FOR = 22 * 3600_000;
/** On days with visitors from many countries some wait their turn. After this, they get the list of the home country. */
const TOO_OLD = 7 * 86_400_000;
/** After a failure, so that a broken service does not eat the day's requests. */
const PAUSE = 3 * 3600_000;
const HOME = "us";

interface RawShow {
  id: string;
  title: string;
  showType: "movie" | "series";
  overview?: string;
  releaseYear?: number;
  firstAirYear?: number;
  lastAirYear?: number;
  genres?: { name: string }[];
  cast?: string[];
  rating?: number;
  runtime?: number;
  seasonCount?: number;
  tmdbId?: string;
  imageSet?: { verticalPoster?: { w240?: string }; horizontalBackdrop?: { w1080?: string } };
  streamingOptions?: Record<string, { service: { id: string; name: string }; addon?: { name: string }; type: string; link: string; price?: { formatted?: string } }[]>;
}
interface RawChanges {
  changes: { showId: string; service: { id: string }; timestamp?: number }[];
  shows: Record<string, RawShow>;
}
/** One title as it is kept. `tmdb` is its number there, like "movie/238". */
export interface Kept {
  detail: TitleDetail;
  tmdb?: string;
  /** Where the pictures are, signed for a year. Visitors load them from us, as the free plan has 1 GB a month for them. */
  pictures: { poster?: string; backdrop?: string };
}
/** Told by its first bytes, as the address of a picture does not always name its kind. */
function imageType(bytes: ArrayBuffer): string | undefined {
  const start = String.fromCharCode(...new Uint8Array(bytes.slice(0, 12)));
  if (start.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (start.startsWith("\x89PNG")) return "image/png";
  if (start.startsWith("RIFF") && start.endsWith("WEBP")) return "image/webp";
  if (start.slice(4) === "ftypavif") return "image/avif";
}
const TYPES = ["free", "subscription", "rent", "buy", "addon"];
const picture = (url: string | undefined) => (url && new RegExp("^https://[a-z]+\\.movieofthenight\\.com/").test(url) && !url.includes(".svg") ? url : undefined);

export function keep(raw: RawShow, country: string, trailers: Film[]): Kept {
  const poster = picture(raw.imageSet?.verticalPoster?.w240);
  const backdrop = picture(raw.imageSet?.horizontalBackdrop?.w1080);
  const year = raw.releaseYear ?? raw.firstAirYear;
  const offers = new Map<string, Offer>();
  for (const o of raw.streamingOptions?.[country] ?? []) {
    const service = o.addon ? `${o.addon.name} on ${o.service.name}` : o.service.name;
    if (!TYPES.includes(o.type) || !o.link.startsWith("https://") || offers.has(service + o.type)) continue;
    offers.set(service + o.type, { service, type: o.type as Offer["type"], link: o.link, ...(o.price?.formatted && { price: o.price.formatted }) });
  }
  const address = (which: string) => `/api/streaming/picture/${country}/${raw.id}/${which}`;
  return {
    pictures: { ...(poster && { poster }), ...(backdrop && { backdrop }) },
    ...(/^(movie|tv)\/\d+$/.test(raw.tmdbId ?? "") && { tmdb: raw.tmdbId }),
    detail: {
      kind: "stream",
      id: Number(raw.id),
      title: raw.title,
      ...(raw.showType === "series" && { series: true as const }),
      ...(year && { date: String(year) }),
      ...(raw.rating && { rating: raw.rating / 10 }),
      ...(poster && { poster: address("poster") }),
      ...(backdrop && { backdrop: address("backdrop") }),
      genres: (raw.genres ?? []).map((g) => g.name),
      ...(raw.overview && { about: raw.overview }),
      ...(raw.runtime && { minutes: raw.runtime }),
      ...(raw.seasonCount && { status: raw.seasonCount === 1 ? "1 season" : `${raw.seasonCount} seasons` }),
      trailers: trailers.filter((t) => isAbout(t.title, raw.title)).slice(0, 3).map((t) => ({ id: t.id, name: t.title })),
      cast: (raw.cast ?? []).slice(0, 12).map((name) => ({ name })),
      similar: [],
      seasons: [],
      offers: [...offers.values()].sort((a, b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type)).slice(0, 10),
    },
  };
}
/** What "movie/238" becomes: a page with cast and trailers, as long as there is a key for Trakt or TMDB. */
type Listed = TitleCard & { tmdb?: string };
const card = ({ detail: d, tmdb }: Kept): Listed => ({ ...(tmdb && { tmdb }), kind: d.kind, id: d.id, title: d.title, genres: d.genres, ...(d.series && { series: d.series }), ...(d.date && { date: d.date }), ...(d.rating && { rating: d.rating }), ...(d.poster && { poster: d.poster }) });
const dayOf = (at: number) => new Date(at).toISOString().slice(0, 10);

/** Keeps the lists, and counts the requests. One object for the whole world, so the count is right. */
export class StreamingMemory {
  private ctx: DurableObjectState;
  private env: Env;
  private running = new Map<string, Promise<void>>();
  constructor(ctx: DurableObjectState, env: Env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url);
    const wanted = searchParams.get("country") ?? "";
    const country = servicesIn(wanted) ? wanted : HOME;
    if (pathname === "/picture") return this.picture(country, searchParams.get("id")!, searchParams.get("which") as "poster" | "backdrop");
    if (pathname === "/title") {
      const id = searchParams.get("id");
      for (const c of new Set([country, HOME])) {
        const found = await this.ctx.storage.get<Kept>(`show:${c}:${id}`);
        if (found) return Response.json({ ...found, country: c.toUpperCase() });
      }
      return Response.json({ error: "not_found" }, { status: 404 });
    }
    const own = await this.edition(country);
    const edition = (own && Date.now() - Date.parse(own.at) < TOO_OLD ? own : undefined) ?? (country === HOME ? undefined : await this.edition(HOME));
    return edition ? Response.json(edition) : Response.json({ error: (await this.ctx.storage.get<string>("trouble")) ?? "no_answer" }, { status: 503 });
  }

  private async picture(country: string, id: string, which: "poster" | "backdrop"): Promise<Response> {
    const name = `picture:${which}:${id}`;
    const send = (bytes: ArrayBuffer) => new Response(bytes, { headers: { "Content-Type": imageType(bytes)!, "Cache-Control": "public, max-age=2592000", "X-Content-Type-Options": "nosniff" } });
    const old = await this.ctx.storage.get<ArrayBuffer>(name);
    if (old) return send(old);
    const url = (await this.ctx.storage.get<Kept>(`show:${country}:${id}`))?.pictures[which];
    const res = url && (await fetch(url, { headers: { Accept: "image/*", "User-Agent": "tv-guide/1.0" }, signal: AbortSignal.timeout(10_000) }).catch(() => null));
    const bytes = res && res.ok ? await res.arrayBuffer().catch(() => null) : null;
    if (!bytes || !imageType(bytes)) {
      const refusal = res && !res.ok ? /<(?:Code|H1|TITLE)>([\w :.-]{1,60})/i.exec(await res.text().catch(() => ""))?.[1] : undefined;
      const reason = !url ? "unknown" : !res ? "no answer" : !res.ok ? `status ${res.status} ${refusal ?? res.headers.get("X-Cache") ?? ""}` : `type ${res.headers.get("Content-Type")}`;
      return new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=300", "X-Reason": reason } });
    }
    // One entry holds at most 2 MB.
    if (bytes.byteLength < 1_900_000) await this.ctx.storage.put(name, bytes);
    return send(bytes);
  }

  private async edition(country: string): Promise<Edition | undefined> {
    const name = `edition:${country}`;
    const old = await this.ctx.storage.get<Edition>(name);
    if (old && Date.now() - Date.parse(old.at) < FRESH_FOR) return old;
    let job = this.running.get(country);
    if (!job) {
      job = this.renew(country)
        .catch(() => console.warn(`streaming ${country}: unexpected answer`))
        .finally(() => this.running.delete(country));
      this.running.set(country, job);
    }
    // Yesterday's list is better than waiting.
    if (old) {
      this.ctx.waitUntil(job);
      return old;
    }
    await job;
    return this.ctx.storage.get<Edition>(name);
  }

  private async renew(country: string): Promise<void> {
    const key = this.env.STREAMING_KEY?.trim();
    const services = servicesIn(country) as ServiceId[] | undefined;
    if (!key || !services) return;
    const store = this.ctx.storage;
    if (Date.now() - ((await store.get<number>(`tried:${country}`)) ?? 0) < PAUSE) return;
    const rest = services.filter((s) => s !== "prime");
    const need = services.length + 1 + Number(rest.length > 0) + Number(services.includes("prime"));
    const day = dayOf(Date.now());
    const spent = await store.get<{ day: string; n: number; home: boolean }>("spent");
    const { n, home } = spent?.day === day ? spent : { n: 0, home: false };
    // The list that most countries get comes first.
    const reserve = country === HOME || home ? 0 : servicesIn(HOME)!.length + 3;
    if (n + need + reserve > PER_DAY) return;
    // Counted before they are sent: better a few too many in the count than in the bill.
    await store.put({ spent: { day, n: n + need, home: home || country === HOME }, [`tried:${country}`]: Date.now() });

    let trouble = "";
    const ask = async <T>(path: string, fields: Record<string, string>): Promise<T | null> => {
      const res = await fetch(`https://api.movieofthenight.com/v4/${path}?${new URLSearchParams({ country, output_language: "en", ...fields })}`, { headers: { "X-API-Key": key, Accept: "application/json" }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
      if (res?.ok) return res.json<T>();
      trouble = res?.status === 401 || res?.status === 403 ? "bad_key" : res?.status === 429 ? "busy" : trouble || "no_answer";
      console.warn(`streaming ${country} ${path}: ${res?.status ?? "no answer"}`);
      return null;
    };
    const tops = await Promise.all(services.map((service) => ask<RawShow[]>("shows/top", { service })));
    const changes = (catalogs: string[], type: "new" | "upcoming") => (catalogs.length ? ask<RawChanges>("changes", { change_type: type, item_type: "show", catalogs: catalogs.join(), order_direction: type === "new" ? "desc" : "asc" }) : null);
    // Prime Video adds so much every day that it would leave no room for the others.
    const [news, prime, next] = await Promise.all([changes(rest, "new"), changes(services.filter((s) => s === "prime"), "new"), changes(services, "upcoming")]);
    if (trouble) await store.put("trouble", trouble);
    if (tops.every((t) => !t?.length)) return;

    const known = await trailerList();
    const trailers = known ? [...known.films, ...known.older] : [];
    const shows = new Map<string, Kept>();
    const take = (raw: RawShow) => {
      const old = shows.get(raw.id);
      if (old) return old;
      const kept = keep(raw, country, trailers);
      shows.set(raw.id, kept);
      return kept;
    };
    const arrivals = (list: RawChanges | null, since = 0): Arrival[] => {
      const seen = new Set<string>();
      return (list?.changes ?? []).flatMap((c): Arrival[] => {
        const show = list!.shows[c.showId];
        const name = c.service.id + c.showId;
        if (!show || !c.timestamp || seen.has(name) || !SERVICES.some((s) => s.id === c.service.id) || (show.releaseYear ?? show.lastAirYear ?? show.firstAirYear ?? 0) < since) return [];
        seen.add(name);
        return [{ service: c.service.id as ServiceId, date: dayOf(c.timestamp * 1000), title: card(take(show)) }];
      });
    };
    const thisYear = Number(day.slice(0, 4));
    const edition: Edition = {
      source: "streaming",
      country: country.toUpperCase(),
      at: new Date().toISOString(),
      services: services.flatMap((id, i) => {
        const list = tops[i] ?? [];
        const of = (type: RawShow["showType"]) => list.filter((s) => s.showType === type).slice(0, 10).map((s) => card(take(s)));
        return list.length ? [{ id, films: of("movie"), series: of("series") }] : [];
      }),
      // Old films move between services all the time. New ones are news.
      fresh: [...arrivals(news, thisYear - 1), ...arrivals(prime, thisYear - 1)].sort((a, b) => b.date.localeCompare(a.date)),
      soon: arrivals(next).filter((a) => a.date > day).sort((a, b) => a.date.localeCompare(b.date)),
    };
    const entries = [...shows].map(([id, kept]) => [`show:${country}:${id}`, kept] as const);
    for (let i = 0; i < entries.length; i += 100) await store.put(Object.fromEntries(entries.slice(i, i + 100)));
    await store.put(`edition:${country}`, edition);
    if (!trouble) await store.delete("trouble");
  }
}

const memory = (env: Env) => (env.STREAMING && env.STREAMING_KEY ? env.STREAMING.get(env.STREAMING.idFromName("main")) : null);

/** The same page without a key: series with new episodes at each service, from TVmaze. */
async function fromGuide(ctx: ExecutionContext): Promise<Edition | null> {
  const list = await guide(ctx);
  if (!list) return null;
  const day = dayOf(Date.now());
  const of = (names: readonly string[]) => list.episodes.filter((e) => names.includes(e.on)).sort((a, b) => b.weight - a.weight);
  const arrival = (id: ServiceId, e: (typeof list.episodes)[0]): Arrival => ({ service: id, date: e.day, title: mazeEpisodeCard(e) });
  return {
    source: "tvmaze",
    country: "",
    at: list.syncedAt,
    services: SERVICES.flatMap(({ id, maze }) => {
      const series = [...new Map(of(maze).map((e) => [e.id, e])).values()].slice(0, 20).map(mazeEpisodeCard);
      return series.length ? [{ id, films: [], series }] : [];
    }),
    fresh: [],
    soon: SERVICES.flatMap(({ id, maze }) => of(maze).filter((e) => e.day > day).map((e) => arrival(id, e))).sort((a, b) => a.date.localeCompare(b.date)),
  };
}

/** GET /api/streaming and /api/streaming/picture/COUNTRY/ID/<poster|backdrop> */
export async function streaming(path: string, env: Env, ctx: ExecutionContext, country: string): Promise<Response> {
  const store = memory(env);
  if (path) {
    const [, from, id, which] = /^picture\/([a-z]{2})\/(\d{1,12})\/(poster|backdrop)$/.exec(path) ?? [];
    return id && store ? store.fetch(`https://memory/picture?country=${from}&id=${id}&which=${which}`) : Response.json({ error: "not_found" }, { status: 404 });
  }
  if (store) {
    const res = await store.fetch(`https://memory/edition?country=${country.toLowerCase()}`);
    // Differs by country, so only the visitor's own browser may keep it.
    if (res.ok) {
      const { services, fresh, soon, ...rest } = await res.json<Edition>();
      const link = ({ tmdb, ...t }: Listed): TitleCard => {
        const [kind, id] = (env.TRAKT_CLIENT_ID || env.TMDB_API_KEY) && tmdb ? tmdb.split("/") : [];
        return id ? { ...t, kind: kind as "movie" | "tv", id: Number(id), stream: t.id } : t;
      };
      const linked = (list: Arrival[]) => list.map((a) => ({ ...a, title: link(a.title) }));
      const edition: Edition = { ...rest, services: services.map((s) => ({ ...s, films: s.films.map(link), series: s.series.map(link) })), fresh: linked(fresh), soon: linked(soon) };
      return Response.json(edition, { headers: { "Cache-Control": "private, max-age=1800" } });
    }
    console.warn(`streaming: ${(await res.json<{ error: string }>()).error}`);
  }
  const list = await fromGuide(ctx);
  return list ? Response.json(list, { headers: { "Cache-Control": "private, max-age=300" } }) : Response.json({ error: "no_answer" }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
/** One title of these lists, for /api/titles/stream/ID. */
export async function streamTitle(env: Env, id: number, country: string): Promise<(Kept & { country: string }) | null> {
  const res = await memory(env)?.fetch(`https://memory/title?id=${id}&country=${country.toLowerCase()}`);
  return res?.ok ? res.json() : null;
}
