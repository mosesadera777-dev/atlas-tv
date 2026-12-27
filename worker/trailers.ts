import { getMaker } from "../src/content/film-makers.ts";
import type { Film, LiveFilm } from "../src/lib/cinema.ts";
import { cached } from "./cache.ts";

/** Written every day by the workflow "Films". */
const LIST = "https://raw.githubusercontent.com/mosesadera777-dev/atlas-tv/trailers/trailers.json";

export async function trailers(ctx: ExecutionContext): Promise<Response> {
  const list = await cached("trailers", 1800, ctx, async () => {
    try {
      const res = await fetch(LIST, { signal: AbortSignal.timeout(10_000) });
      if (!res.ok) return null;
      const { films, live } = await res.json<{ films: Film[]; live: LiveFilm[] }>();
      const known = (f: { id: string; by: string }) => /^[\w-]{11}$/.test(f.id) && getMaker(f.by);
      return { films: films.filter(known), live: live.filter(known) };
    } catch {
      return null;
    }
  });
  // Without an answer, the page keeps the trailers that it was built with.
  if (!list) return Response.json({ error: "no_answer" }, { status: 503 });
  return Response.json(list, { headers: { "Cache-Control": "public, max-age=900" } });
}
