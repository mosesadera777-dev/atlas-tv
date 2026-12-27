/** What the sources of films and series have in common (titles.ts, trakt.ts). */

/** The source answered with an error, or not at all. */
export class Refused extends Error {
  status: number;
  /** After how many seconds the source wants to be asked again, for errors about too many requests. */
  wait?: number;
  constructor(status: number, wait?: number) {
    super(`refused with ${status}`);
    this.status = status;
    this.wait = wait;
  }
}
export async function answer<T>(url: string, init: RequestInit, seconds: number): Promise<T> {
  // Without the address, because that may hold the key.
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(8000), cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": seconds, "300-599": 0 } } } as RequestInit).catch(() => null);
  if (!res?.ok) throw new Refused(res?.status ?? 0, Number(res?.headers.get("Retry-After")) || undefined);
  return res.json<T>();
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const date = (d: string | null | undefined) => (d && DATE.test(d) ? { date: d } : {});
export const score = (n: number | null | undefined) => (n ? { rating: Math.round(n * 10) / 10 } : {});
export const today = () => new Date().toISOString().slice(0, 10);
