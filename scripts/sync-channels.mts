/** Takes a new snapshot of TV channels from the iptv-org directory. Run: npm run data:channels */
import { writeFile } from "node:fs/promises";
import { isOwnStream, type Channel } from "../src/lib/channel-rules.ts";
import { readDirectory } from "./directory.mts";

const { languages, entries } = await readDirectory();
const found = new Map<string, Channel>();
for (const { home, ...c } of entries) if (!home && !found.has(c.id) && isOwnStream(c.url, c.site)) found.set(c.id, { ...c, languages: languages.get(c.id) ?? [] });
const has = (c: Channel, ...names: string[]) => names.some((n) => c.categories.includes(n));
const weight = (c: Channel) => (has(c, "religious") ? 3 : has(c, "public", "general") ? 0 : has(c, "news") ? 1 : 2);
const list = [...found.values()].sort((a, b) => a.country.localeCompare(b.country) || weight(a) - weight(b) || a.name.localeCompare(b.name));
if (list.length < 100) throw new Error(`Only ${list.length} channels, so nothing was written`);
await writeFile(new URL("../src/data/channels.json", import.meta.url), JSON.stringify({ syncedAt: new Date().toISOString().slice(0, 10), channels: list }, null, 1) + "\n");
console.log(`${list.length} channels from ${new Set(list.map((c) => c.country)).size} countries`);
