export type Ask = <T>(what: string, query: Record<string, string>) => Promise<T[]>;

/** How a channel may be named: by ID, by handle, or by its old user name. */
export const NAME = /^(UC[\w-]{22}|@[\w.%-]{3,60}|user\/[\w.%-]{2,60})$/;

/** Asks YouTube's Data API. Always name the `fields`: whole answers take longer to read than a free Worker may work. */
export const youtube =
  (key: string): Ask =>
  async <T,>(what: string, query: Record<string, string>) => {
    const url = new URL(`https://www.googleapis.com/youtube/v3/${what}`);
    url.search = new URLSearchParams({ ...query, key }).toString();
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (res.status === 404) return []; // a channel without broadcasts has no such list
    if (!res.ok) throw new Error(`YouTube's API answers ${res.status}`);
    return (await res.json<{ items?: T[] }>()).items ?? [];
  };

export const byName = (name: string): Record<string, string> =>
  name.startsWith("UC") ? { id: name } : { [name.startsWith("@") ? "forHandle" : "forUsername"]: decodeURIComponent(name.replace("user/", "")) };
export async function resolve(ask: Ask, name: string): Promise<string | null> {
  if (name.startsWith("UC")) return name;
  const [hit] = await ask<{ id: string }>("channels", { part: "id", fields: "items/id", ...byName(name) });
  return hit?.id ?? null;
}

/** "PT1H2M3S" in seconds. */
export const seconds = (iso = ""): number => {
  const [, d, h, m, s] = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso) ?? [];
  return Number(d ?? 0) * 86400 + Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0);
};
