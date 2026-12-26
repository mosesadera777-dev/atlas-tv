import { STATIONS } from "../src/content/stations.ts";
import { cached } from "./cache.ts";

interface ApiVideo {
  id: string;
  onair?: boolean;
  allow_embed?: boolean;
  /** "allow" or "deny", then the countries it is about. "allow" alone means everywhere. */
  geoblocking?: string[];
}

const openIn = ([rule, ...countries]: string[], country: string) => {
  const named = countries.includes(country.toLowerCase());
  return rule === "deny" ? !named : countries.length === 0 || named;
};

/** Which stations somebody in this country can watch now. Dailymotion's API is open to everybody and needs no key. */
export async function stations(ctx: ExecutionContext, country: string): Promise<Response> {
  const wanted = STATIONS.flatMap((s) => s.dailymotion ?? []);
  const known = await cached<ApiVideo[]>("stations", 300, ctx, async () => {
    try {
      const query = new URLSearchParams({ ids: wanted.join(","), fields: "id,onair,allow_embed,geoblocking", limit: "100" });
      const res = await fetch(`https://api.dailymotion.com/videos?${query}`, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) throw new Error(`Dailymotion answers ${res.status}`);
      return (await res.json<{ list: ApiVideo[] }>()).list;
    } catch (error) {
      console.warn(String(error));
      return null;
    }
  });
  const onAir = new Set((known ?? []).filter((v) => v.onair && v.allow_embed && openIn(v.geoblocking ?? ["allow"], country)).map((v) => v.id));
  const open = STATIONS.filter((s) => (s.dailymotion ? onAir.has(s.dailymotion) : !s.only || s.only.includes(country))).map((s) => s.id);
  return Response.json({ open }, { headers: { "Cache-Control": "private, max-age=60" } });
}
