import { getMaker } from "../src/content/film-makers.ts";
import type { BoxOffice } from "../src/lib/box-office.ts";
import type { Demand } from "../src/lib/demand.ts";
import type { Guide } from "../src/lib/new-episodes.ts";
import type { Film, LiveFilm } from "../src/lib/cinema.ts";
import { cached } from "./cache.ts";

/** Our workflows on GitHub write their lists to branches of their own, every day. */
const BRANCHES = "https://raw.githubusercontent.com/mosesadera777-dev/atlas-tv";

export async function trailerList(): Promise<{ films: Film[]; live: LiveFilm[]; older: Film[] } | null> {
  try {
    const res = await fetch(`${BRANCHES}/trailers/trailers.json`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return null;
    const { films, live, older = [] } = await res.json<{ films: Film[]; live: LiveFilm[]; older?: Film[] }>();
    const known = (f: { id: string; by: string }) => /^[\w-]{11}$/.test(f.id) && getMaker(f.by);
    return { films: films.filter(known), live: live.filter(known), older: older.filter(known) };
  } catch {
    return null;
  }
}
export async function trailers(ctx: ExecutionContext): Promise<Response> {
  const list = await cached("trailers", 1800, ctx, async () => {
    const all = await trailerList();
    return all && { films: all.films, live: all.live };
  });
  // Without an answer, the page keeps the trailers that it was built with.
  if (!list) return Response.json({ error: "no_answer" }, { status: 503 });
  return Response.json(list, { headers: { "Cache-Control": "public, max-age=900" } });
}

/** What is new on television and streaming services, collected by the workflow "New episodes". Passed on unread: it is ours. */
export const guide = (ctx: ExecutionContext): Promise<Guide | null> =>
  cached("new-episodes", 3600, ctx, async () => {
    const res = await fetch(`${BRANCHES}/guide/new-episodes.json`, { signal: AbortSignal.timeout(10_000) }).catch(() => null);
    return res?.ok ? res.json<Guide>() : null;
  });
export async function newEpisodes(ctx: ExecutionContext): Promise<Response> {
  const list = await guide(ctx);
  if (!list) return Response.json({ error: "no_answer" }, { status: 503 });
  return Response.json(list, { headers: { "Cache-Control": "public, max-age=1800" } });
}

/** The newest films and episodes that many people watch, collected by the workflow "In demand". */
export async function demand(ctx: ExecutionContext): Promise<Response> {
  const list = await cached("demand", 1800, ctx, async () => {
    const res = await fetch(`${BRANCHES}/demand/demand.json`, { signal: AbortSignal.timeout(10_000) }).catch(() => null);
    return res?.ok ? res.json<Demand>() : null;
  });
  if (!list) return Response.json({ error: "no_answer" }, { status: 503 });
  return Response.json(list, { headers: { "Cache-Control": "public, max-age=600" } });
}

export async function readBoxOffice(): Promise<BoxOffice | null> {
  const res = await fetch(`${BRANCHES}/box-office/box-office.json`, { signal: AbortSignal.timeout(10_000) }).catch(() => null);
  return res?.ok ? res.json<BoxOffice>() : null;
}
/** Films in cinemas that most people look up, collected by the workflow "Box office". */
export async function boxOffice(ctx: ExecutionContext): Promise<Response> {
  const list = await cached("box-office", 3600, ctx, readBoxOffice);
  if (!list) return Response.json({ error: "no_answer" }, { status: 503 });
  return Response.json(list, { headers: { "Cache-Control": "public, max-age=1800" } });
}

/** Channels without a picture in the last daily tests, noted by the workflow "Watch channels". Without that list, all count as fine. */
export const darkChannels = async (ctx: ExecutionContext): Promise<string[]> =>
  (await cached<string[]>("dark", 1800, ctx, async () => {
    const res = await fetch(`${BRANCHES}/watched/dark.json`, { signal: AbortSignal.timeout(5_000) }).catch(() => null);
    const list = res?.ok ? await res.json<unknown>().catch(() => null) : null;
    return Array.isArray(list) ? list.filter((id) => typeof id === "string").slice(0, 2_000) : [];
  }))!;
