/**
 * Tries every channel the way a visitor's browser would, and hides those that do not answer
 * or do not allow playback on other sites. Run it on your own computer: npm run data:check
 * Results depend on the country you run it from.
 */
import { readFile, writeFile } from "node:fs/promises";
import { SITE_URL } from "../src/config/site.ts";
import type { Channel } from "../src/lib/channel-rules.ts";
import { firstVariant } from "../src/lib/playlist.ts";

const { channels } = JSON.parse(await readFile(new URL("../src/data/channels.json", import.meta.url), "utf8")) as { channels: Channel[] };
async function playlist(url: string): Promise<{ text: string; url: string } | string> {
  try {
    const res = await fetch(url, { headers: { Origin: SITE_URL, Referer: `${SITE_URL}/` }, signal: AbortSignal.timeout(12_000) });
    if (!res.ok) return `answers ${res.status}`;
    const allowed = res.headers.get("access-control-allow-origin");
    if (allowed !== "*" && allowed !== SITE_URL) return "does not allow other sites";
    const text = await res.text();
    return text.trimStart().startsWith("#EXTM3U") ? { text, url: res.url } : "is not a playlist";
  } catch {
    return "does not answer";
  }
}
async function problem(c: Channel): Promise<string | null> {
  const first = await playlist(c.url);
  if (typeof first === "string") return first;
  const next = firstVariant(first.text, first.url);
  if (!next) return null;
  const second = await playlist(next);
  return typeof second === "string" ? second : null;
}
const silent: Record<string, string> = {};
const queue = [...channels];
await Promise.all(
  Array.from({ length: 24 }, async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      const why = await problem(c);
      if (why) silent[c.id] = why;
    }
  })
);
const bad = Object.keys(silent).length;
const reasons: Record<string, number> = {};
for (const why of Object.values(silent)) reasons[why] = (reasons[why] ?? 0) + 1;
console.log(`${channels.length - bad} of ${channels.length} channels play`, reasons);
if (bad > channels.length * 0.85) {
  console.error("Nearly everything failed, which looks like a problem with this connection. Nothing was changed.");
  process.exit(1);
}
await writeFile(new URL("../src/data/silent.json", import.meta.url), JSON.stringify(Object.keys(silent).sort(), null, 1) + "\n");
