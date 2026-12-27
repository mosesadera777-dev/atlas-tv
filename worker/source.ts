/** What the sources of films and series have in common (titles.ts, trakt.ts). */

/** The source answered with an error, or not at all. */
export class Refused extends Error {
  status: number;
  /** Which limit was reached, for errors about too many requests. */
  limit?: string;
  constructor(status: number, limit?: string) {
    super(`refused with ${status}`);
    this.status = status;
    this.limit = limit;
  }
}
export async function answer<T>(url: string, init: RequestInit, seconds: number): Promise<T> {
  // Without the address, because that may hold the key.
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(8000), cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": seconds, "300-599": 0 } } } as RequestInit).catch(() => null);
  if (!res?.ok) {
    const name = /"name":"(\w{1,40})"/.exec(res?.headers.get("X-Ratelimit") ?? "")?.[1] ?? "not named";
    throw new Refused(res?.status ?? 0, res?.status === 429 ? `limit ${name}, try again in ${Number(res.headers.get("Retry-After")) || "?"} s` : undefined);
  }
  return res.json<T>();
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const date = (d: string | null | undefined) => (d && DATE.test(d) ? { date: d } : {});
export const score = (n: number | null | undefined) => (n ? { rating: Math.round(n * 10) / 10 } : {});
export const today = () => new Date().toISOString().slice(0, 10);
