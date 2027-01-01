/**
 * Puts the parts of the workflow "Watch channels" together: node scripts/join-watched.mts PARTS BEFORE RESULT
 * BEFORE is the result of the last time. Out come watched.json, the pictures of new channels, and dark.json with those
 * that showed no picture for two days, which the site passes over (worker/lists.ts).
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { countMissed, inTheDark, type Watched } from "../src/lib/watched.ts";

type All = Record<string, Watched>;
const [parts, last, result] = process.argv.slice(2);
const read = async <T,>(file: string) => JSON.parse(await readFile(file, "utf8")) as T;
const files = await readdir(parts);
const join = async <T,>(name: string) => Object.assign({}, ...(await Promise.all(files.filter((f) => f.startsWith(name)).map((f) => read<T>(`${parts}/${f}`))))) as T;
const syncedAt = new Date().toISOString();
const before = await read<{ channels: All }>(last).then((b) => b.channels, () => ({}) as All);
const now = countMissed(await join<All>("part-"), before, syncedAt);
const share = (all: All) => Object.values(all).filter((w) => w.ok).length / Math.max(1, Object.keys(all).length);
console.log(`${Object.keys(now).length} channels, ${Math.round(share(now) * 100)} of 100 play. Last time ${Math.round(share(before) * 100)}`);
// So many cannot break down in one day. Then something was wrong with the test, and the last one stays.
if (!process.env.ONLY && share(now) < share(before) * 0.7) throw new Error("This test is not to be trusted");
// A test of some channels leaves what is known about the others.
const channels = process.env.ONLY ? { ...before, ...now } : now;
const dark = inTheDark(channels);
await writeFile(`${result}/watched.json`, JSON.stringify({ syncedAt, channels }));
await writeFile(`${result}/frames.json`, JSON.stringify(await join("frames-")));
await writeFile(`${result}/dark.json`, JSON.stringify(dark));
console.log(`${dark.length} have shown no picture for two days: ${dark.slice(0, 200).join(", ")}`);
