/**
 * Puts the newest programs of stations without a stream for everybody on the site, and says what it takes, to look through:
 * git fetch origin programs && git show FETCH_HEAD:programs.json | npm run data:programs
 * --ok=ID,ID are stations whose YouTube channel was only found by a search, and is theirs. One that is somebody else's
 * belongs in src/content/not-theirs.json, and one that should not be shown in src/content/left-out.json.
 */
import { readFile } from "node:fs/promises";
import { text } from "node:stream/consumers";
import { isListable, type Channel } from "../src/lib/channel-rules.ts";
import { addPrograms, type Found } from "../src/lib/programs.ts";
import { inList } from "../src/lib/watched.ts";
import { readDirectory } from "./directory.mts";
import { writeChannels } from "./write-channels.mts";

const now = JSON.parse(await readFile(new URL("../src/data/channels.json", import.meta.url), "utf8")) as { syncedAt: string; watchedAt?: string; channels: Channel[] };
const { syncedAt, found } = JSON.parse(await text(process.stdin)) as { syncedAt: string; found: Record<string, Found> };
const notTheirs = JSON.parse(await readFile(new URL("../src/content/not-theirs.json", import.meta.url), "utf8")) as string[];
const { rows, blocked, languages } = await readDirectory();
const ok = process.argv.find((a) => a.startsWith("--ok="))?.slice(5).split(",") ?? [];
const known = new Set([...ok, ...now.channels.filter((c) => c.programs).map((c) => c.id)]);
const fit = Object.fromEntries(Object.entries(found).filter(([id, f]) => rows.has(id) && isListable(rows.get(id)!, blocked) && !notTheirs.includes(f.tube)));
const { channels, added, passed } = addPrograms(now.channels, fit, rows, known, syncedAt);
const before = new Set(now.channels.map((c) => c.id));
const line = (id: string) => {
  const f = found[id];
  return `${id} | ${rows.get(id)?.name} | ${f.name}, ${f.country ?? "?"}, ${f.followers} followers${f.links ? ", names its website" : ""} | ${f.by} | ${f.usable} usable, ${f.minutes} min, ${f.newest} | ${f.titles.slice(0, 2).join(" / ")}`;
};
for (const id of added) console.log(before.has(id) ? "SPARE" : "NEW", line(id));
for (const [id, why] of Object.entries(passed)) console.log("PASSED", why, "|", line(id));
console.log(`${now.channels.length} channels before, ${channels.length} now, from ${new Set(channels.map((c) => c.country)).size} countries`);
await writeChannels({ ...now, channels: channels.map((c) => (c.programs && !c.languages ? { ...c, languages: languages.get(c.id) ?? [] } : c)).sort(inList) });
process.exit(0);
