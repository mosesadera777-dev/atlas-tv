/**
 * What YouTube says about the names in data/youtube-guesses.json: who runs the channel, from which country, how many follow
 * it, and whether it links to the broadcaster's website. Nothing is added here: that is decided with scripts/take-youtube.mts.
 * Runs on GitHub (workflow "YouTube names"): node scripts/check-youtube.mts OUTPUT. One of 10,000 free units a day for each name.
 * ONLY names the channels to look up, such as "ERiTV1.er,TGB.gw".
 */
import { readFile, writeFile } from "node:fs/promises";
import type { About } from "../src/lib/library-types.ts";
import { ask } from "./ask-worker.mts";

const guesses = JSON.parse(await readFile(new URL("../data/youtube-guesses.json", import.meta.url), "utf8")) as Record<string, string[]>;
/** As YouTube writes them. One that is not would make the Worker refuse its whole group. */
const only = process.env.ONLY?.split(",").filter(Boolean) ?? [];
const names = [...new Set(Object.entries(guesses).flatMap(([id, list]) => (only.length === 0 || only.includes(id) ? list : [])))].filter((n) => /^(UC[\w-]{22}|@[\w.%-]{3,60}|user\/[\w.%-]{2,60})$/.test(n));
const known: Record<string, About> = {};
for (let i = 0; i < names.length; i += 20) for (const a of await ask<About[]>("library/channels", names.slice(i, i + 20))) known[a.asked] = a;
await writeFile(process.argv[2], JSON.stringify(known, null, 1) + "\n");
console.log(`${names.length} names, ${Object.keys(known).length} exist`);
