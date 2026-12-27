/**
 * Takes over what the workflow "YouTube names" found: git show FETCH_HEAD:names.json | node scripts/take-youtube.mts
 * Only channels that link to the broadcaster's website or have at least 5,000 followers (1,000 if from its country), and none of
 * src/content/not-theirs.json, which turned out by eye to be somebody else's. Prints what it adds, to look through.
 */
import { readFile, writeFile } from "node:fs/promises";
import { text } from "node:stream/consumers";
import type { About } from "../src/lib/library-types.ts";
import { readDirectory } from "./directory.mts";

const json = async <T,>(path: string) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8")) as T;
const known = JSON.parse(await text(process.stdin)) as Record<string, About>;
const [guesses, notTheirs, official, { rows }] = await Promise.all([
  json<Record<string, string[]>>("data/youtube-guesses.json"),
  json<string[]>("src/content/not-theirs.json"),
  json<{ youtube: Record<string, string[]> }>("data/official.json"),
  readDirectory(),
]);
const host = (site = "") => site.replace(/^https?:\/\/(www\.)?/, "").split("/")[0].toLowerCase();
let added = 0;
for (const [id, names] of Object.entries(guesses)) {
  const site = host(rows.get(id)?.website);
  const [best] = names
    .filter((n) => known[n] && !notTheirs.includes(n))
    .map((n) => ({ ...known[n], links: site !== "" && known[n].about.toLowerCase().includes(site), home: known[n].country?.toLowerCase() === id.split(".").at(-1) }))
    .filter((a) => a.links || a.subscribers >= (a.home ? 1_000 : 5_000))
    .sort((a, b) => b.subscribers - a.subscribers);
  if (!best) continue;
  for (const [key, list] of Object.entries(official.youtube)) {
    if (!key.split(" ").includes(id)) continue;
    // The one found by name goes before what the website mentioned, which may be the parent company.
    delete official.youtube[key];
    const others = key.split(" ").filter((i) => i !== id).join(" ");
    if (others) official.youtube[others] = list;
  }
  official.youtube[id] = [best.channel];
  added++;
  console.log(`${id}: ${best.name}, ${best.subscribers} followers, ${best.country ?? "no country"}${best.links ? ", links to its website" : ""}`);
}
await writeFile(new URL("../data/official.json", import.meta.url), JSON.stringify(official, null, 1) + "\n");
console.log(`${added} added`);
