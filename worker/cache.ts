/** Keeps a JSON answer at the edge, so that a thousand visitors cause one request. */
export async function cached<T>(key: string, seconds: number, ctx: ExecutionContext, make: () => Promise<T | null>): Promise<T | null> {
  const address = new Request(`https://cache.atlas-tv.internal/${key}`);
  const hit = await caches.default.match(address);
  if (hit) return hit.json<T>();
  const value = await make();
  if (value !== null) {
    ctx.waitUntil(caches.default.put(address, Response.json(value, { headers: { "Cache-Control": `public, max-age=${seconds}` } })));
  }
  return value;
}
