/**
 * Puts the result of the workflow "Channels" on the site, and says what changes. See README.md.
 * git fetch origin checked && git show FETCH_HEAD:channels.json | npm run data:channels
 */
import { readFile, writeFile } from "node:fs/promises";
import type { Channel } from "../src/lib/channel-rules.ts";

const read = async (path: string) => JSON.parse(await readFile(new URL(`../src/${path}`, import.meta.url), "utf8")) as unknown;
let input = "";
for await (const chunk of process.stdin) input += String(chunk);
const { syncedAt, channels: checked, asked = {}, others = {} } = JSON.parse(input) as { syncedAt: string; channels: (Channel & { says?: string })[]; asked?: Record<string, string>; others?: Record<string, string> };
const leftOut = new Set((await read("content/left-out.json")) as string[]);
const old = ((await read("data/channels.json")) as { channels: Channel[] }).channels;
const featured = (await read("content/featured.json")) as string[];
const next = checked.filter((c) => !leftOut.has(c.id));
const ids = new Set(next.map((c) => c.id));
const oldIds = new Set(old.map((c) => c.id));

for (const c of next.filter((c) => !oldIds.has(c.id))) console.log(`NEW ${c.country} ${c.id} | ${c.name} | ${c.categories.join()} | ${c.site} | ${c.video ? `YouTube ${c.says}` : new URL(c.url).host}${c.home ? " | home only" : ""}`);
for (const [ids, says] of Object.entries(others)) console.log(`OTHER NAME ${ids} | ${says}`);
const gone = old.filter((c) => !ids.has(c.id));
console.log(`GONE ${gone.length}: ${gone.map((c) => c.id).join(", ")}`);
console.log("FEATURED BUT GONE:", featured.filter((id) => !ids.has(id)).join(", ") || "none");
console.log(`${old.length} channels before, ${next.length} now, from ${new Set(next.map((c) => c.country)).size} countries`);
if (next.length < old.length * 0.8 && !process.argv.includes("--anyway")) throw new Error("A fifth of the channels would go. Nothing was changed.");
await writeFile(new URL("../src/data/channels.json", import.meta.url), JSON.stringify({ syncedAt, channels: next.map((c) => ({ ...c, says: undefined })) }, null, 1) + "\n");
const official = new URL("../data/official.json", import.meta.url);
const known = JSON.parse(await readFile(official, "utf8")) as { asked?: Record<string, string> };
await writeFile(official, JSON.stringify({ ...known, asked: { ...known.asked, ...asked } }, null, 1) + "\n");
