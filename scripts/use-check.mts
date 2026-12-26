/**
 * Takes over the result of the workflow "Channels": which channels stay hidden.
 * Reads the notes of the run, as GitHub's API gives them, from standard input. See README.md.
 *
 * GitHub's computers are in the United States. A channel that was open until now and only refuses them (403)
 * stays, because it may well be open elsewhere.
 */
import { readFile, writeFile } from "node:fs/promises";
import type { Channel } from "../src/lib/channel-rules.ts";

const file = (name: string) => new URL(`../src/data/${name}.json`, import.meta.url);
const json = async (name: string) => JSON.parse(await readFile(file(name), "utf8")) as unknown;
let input = "";
for await (const chunk of process.stdin) input += String(chunk);
const notes = (JSON.parse(input) as { title: string; message: string }[]).filter((n) => n.title.startsWith("silent"));
const failed = new Map(notes.flatMap((n) => n.message.split(" ").map((x) => [x.slice(0, x.lastIndexOf("=")), x.slice(x.lastIndexOf("=") + 1)] as const)));
const { channels } = (await json("channels")) as { channels: Channel[] };
if (failed.size === 0 || failed.size > channels.length * 0.6) throw new Error(`${failed.size} channels failed, which does not look right. Nothing was changed.`);

const before = new Set((await json("silent")) as string[]);
const known = new Set(process.argv.slice(2)); // channels that are new since the last time, and so were never open here
const silent = channels.filter((c) => failed.has(c.id) && !(failed.get(c.id) === "403" && !before.has(c.id) && !known.has(c.id))).map((c) => c.id);
await writeFile(file("silent"), JSON.stringify(silent.sort(), null, 1) + "\n");
console.log(`${channels.length - silent.length} of ${channels.length} channels are on the site`);
console.log("Off since the last time:", silent.filter((id) => !before.has(id)).join(", ") || "none");
