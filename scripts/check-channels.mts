/**
 * Tries every channel the way a visitor's browser would, and hides those that do not answer
 * or do not allow playback on other sites. Run it on your own computer: npm run data:check
 * Results depend on the country you run it from.
 */
import { readFile, writeFile } from "node:fs/promises";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { SITE_ORIGIN } from "../src/config/site.ts";
import type { Channel } from "../src/lib/channel-rules.ts";
import { firstVariant } from "../src/lib/playlist.ts";

// Node gives up on an address after a quarter of a second. Servers on another continent need longer.
setDefaultAutoSelectFamilyAttemptTimeout(5_000);

const AT_ONCE = 10; // gentle on a home connection
const PATIENCE = 20_000;
const only = process.env.CHANNELS ?? new URL("../src/data/channels.json", import.meta.url); // for tests

const { channels } = JSON.parse(await readFile(only, "utf8")) as { channels: Channel[] };
async function playlist(url: string): Promise<{ text: string; url: string } | string> {
  try {
    const res = await fetch(url, { headers: { Origin: SITE_ORIGIN, Referer: `${SITE_ORIGIN}/` }, signal: AbortSignal.timeout(PATIENCE) });
    if (!res.ok) return `answers ${res.status}`;
    const allowed = res.headers.get("access-control-allow-origin");
    if (allowed !== "*" && allowed !== SITE_ORIGIN) return "does not allow other sites";
    const text = await res.text();
    return text.trimStart().startsWith("#EXTM3U") ? { text, url: res.url } : "is not a playlist";
  } catch (error) {
    const { name, cause } = error as { name?: string; cause?: { code?: string } };
    return `does not answer (${name === "TimeoutError" ? "too slow" : (cause?.code ?? name ?? "unknown")})`;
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
let silent: Record<string, string> = {};
async function round(list: Channel[], title: string) {
  const found: Record<string, string> = {};
  const queue = [...list];
  let done = 0;
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let c = queue.shift(); c; c = queue.shift()) {
        const why = await problem(c);
        if (why) found[c.id] = why;
        done += 1;
        if (done % 25 === 0 || done === list.length) console.log(`${title}: ${done} of ${list.length}, ${done - Object.keys(found).length} play`);
      }
    })
  );
  silent = found;
}
await round(channels, "First try");
const again = channels.filter((c) => silent[c.id]?.startsWith("does not answer"));
const settled = Object.fromEntries(Object.entries(silent).filter(([, why]) => !why.startsWith("does not answer")));
if (again.length > 0) {
  await round(again, "Second try");
  silent = { ...settled, ...silent };
}
const bad = Object.keys(silent).length;
const reasons: Record<string, number> = {};
for (const why of Object.values(silent)) reasons[why] = (reasons[why] ?? 0) + 1;
console.log(`${channels.length - bad} of ${channels.length} channels play`, reasons);
if (bad > channels.length * 0.85) {
  console.error("Nearly everything failed, which looks like a problem with this connection. Nothing was changed.");
  process.exit(1);
}
if (process.env.REPORT) await writeFile(process.env.REPORT, JSON.stringify(silent, null, 1) + "\n");
if (process.env.GITHUB_ACTIONS) {
  // Notes on the run, which anybody can read through GitHub's API. GitHub keeps ten of them and cuts long ones.
  const lines = Object.entries(silent).map(([id, why]) => `${id}=${/^answers (\d+)/.exec(why)?.[1] ?? why.replace(/[^a-z]/gi, "").slice(0, 12)}`);
  for (let part = 1, note = ""; lines.length > 0 || note; part++, note = "") {
    while (lines.length > 0 && note.length + lines[0].length < 3000) note += `${lines.shift()} `;
    console.log(`::notice title=silent ${part}::${note.trim()}`);
  }
}
if (!process.env.CHANNELS) await writeFile(new URL("../src/data/silent.json", import.meta.url), JSON.stringify(Object.keys(silent).sort(), null, 1) + "\n");
