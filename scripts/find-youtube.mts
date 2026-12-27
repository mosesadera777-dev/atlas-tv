/**
 * Asks Wikidata (CC0) for the YouTube channels of television stations, for those whose own website did not name one,
 * and adds them to data/official.json. Run now and then: node scripts/find-youtube.mts
 * Whether a channel is on the air, and under the station's name, finds out the workflow "Channels".
 */
import { readFile, writeFile } from "node:fs/promises";
import { fromRow, isListable, parseCsv } from "../src/lib/channel-rules.ts";
import { readDirectory } from "./directory.mts";
import { plainName } from "./more-lists.mts";

/** Television channel, television station, online television, broadcaster, public broadcaster, … */
const KINDS = ["Q2001305", "Q1616075", "Q15265344", "Q10689397", "Q1254874", "Q1126006", "Q17138557"].map((q) => `wd:${q}`).join(" ");
async function ask(query: string) {
  const res = await fetch(`https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}`, { headers: { Accept: "text/csv", "User-Agent": "tv-guide/1.0" }, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`Wikidata: ${res.status}`);
  return parseCsv(await res.text());
}
const [tubes, names, { rows, blocked, known }] = await Promise.all([
  ask(`SELECT DISTINCT ?x ?tube ?country WHERE { VALUES ?t { ${KINDS} } ?x wdt:P31 ?t ; wdt:P2397 ?tube . OPTIONAL { ?x wdt:P17/wdt:P297 ?country } }`),
  ask(`SELECT ?x ?name WHERE { VALUES ?t { ${KINDS} } ?x wdt:P31 ?t ; wdt:P2397 [] ; rdfs:label|skos:altLabel ?name . FILTER(LANG(?name) IN ("en","mul","fr","pt","ar","es")) }`),
  readDirectory(),
]);
const called = Map.groupBy(names, (r) => r.x);
const there = new Map<string, Set<string>>();
for (const t of tubes) for (const { name } of called.get(t.x) ?? []) {
  const key = `${t.country} ${plainName(name)}`;
  there.set(key, (there.get(key) ?? new Set()).add(t.tube));
}
const path = new URL("../data/official.json", import.meta.url);
const official = JSON.parse(await readFile(path, "utf8")) as { youtube: Record<string, string[]> };
const have = new Set(Object.keys(official.youtube).flatMap((k) => k.split(" ")));
let added = 0;
for (const row of rows.values()) {
  const { country } = fromRow(row);
  if (have.has(row.id) || !isListable(row, blocked) || !known.has(country)) continue;
  const fits = new Set([row.name, ...(row.alt_names ?? "").split(";")].flatMap((n) => (plainName(n) ? [...(there.get(`${country} ${plainName(n)}`) ?? [])] : [])));
  if (fits.size !== 1) continue;
  official.youtube[row.id] = [...fits];
  added++;
  if (process.argv.includes(country)) console.log(row.id, ...fits);
}
await writeFile(path, JSON.stringify(official, null, 1) + "\n");
console.log(`${tubes.length} YouTube channels at Wikidata, ${added} added`);
