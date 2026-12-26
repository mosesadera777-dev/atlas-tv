/** Takes a new snapshot of TV channels from the iptv-org directory. Run: npm run data:channels */
import { readFile, writeFile } from "node:fs/promises";
import { COUNTRIES } from "../src/data/countries.ts";
import { parseCsv, readPlaylist, type Channel, type Row } from "../src/lib/channel-rules.ts";

/** Null when there is no such file. The server turns some requests away when many come at once, so it is asked again. */
const get = async (path: string): Promise<string | null> => {
  for (let wait = 2_000; ; wait *= 2) {
    const res = await fetch(`https://raw.githubusercontent.com/iptv-org/${path}`, { signal: AbortSignal.timeout(60_000) }).catch(() => null);
    if (res?.ok) return res.text();
    if (res?.status === 404) return null;
    if (wait > 20_000) throw new Error(`${path}: ${res?.status ?? "no answer"}`);
    await new Promise((done) => setTimeout(done, wait));
  }
};
const [channels, blocklist, feeds] = await Promise.all([get("database/master/data/channels.csv"), get("database/master/data/blocklist.csv"), get("database/master/data/feeds.csv")]);
if (!channels || !blocklist || !feeds) throw new Error("The directory has moved");
const rows = new Map(parseCsv(channels).map((r) => [r.id, r as unknown as Row]));
const blocked = new Set(parseCsv(blocklist).map((r) => r.channel));
const spoken = new Map<string, string[]>();
for (const f of parseCsv(feeds)) if (f.languages && (f.is_main === "TRUE" || !spoken.has(f.channel))) spoken.set(f.channel, f.languages.split(";").slice(0, 3));
/** Our own exceptions: channels whose owners asked, or that turned out wrong. */
const leftOut = new Set<string>(JSON.parse(await readFile(new URL("../src/content/left-out.json", import.meta.url), "utf8")));

const known = new Set(COUNTRIES.map((c) => c.code));
const found = new Map<string, Channel>();
const queue = COUNTRIES.map((c) => (c.code === "GB" ? "uk" : c.code.toLowerCase()));
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let code = queue.shift(); code; code = queue.shift()) {
      const text = await get(`iptv/master/streams/${code}.m3u`);
      for (const c of text ? readPlaylist(text, rows, blocked) : []) if (!found.has(c.id) && !leftOut.has(c.id) && known.has(c.country)) found.set(c.id, { ...c, languages: spoken.get(c.id) ?? [] });
    }
  })
);
const has = (c: Channel, ...names: string[]) => names.some((n) => c.categories.includes(n));
const weight = (c: Channel) => (has(c, "religious") ? 3 : has(c, "public", "general") ? 0 : has(c, "news") ? 1 : 2);
const list = [...found.values()].sort((a, b) => a.country.localeCompare(b.country) || weight(a) - weight(b) || a.name.localeCompare(b.name));
if (list.length < 100) throw new Error(`Only ${list.length} channels, so nothing was written`);
await writeFile(new URL("../src/data/channels.json", import.meta.url), JSON.stringify({ syncedAt: new Date().toISOString().slice(0, 10), channels: list }, null, 1) + "\n");
console.log(`${list.length} channels from ${new Set(list.map((c) => c.country)).size} countries`);
