/**
 * Looks up at Wikidata (CC0) the year of films whose title does not tell it: node scripts/film-years.mts src/data/film-years.json
 * Many films share a name, so a year counts only if the length fits and no other film of that name could fit too, or if
 * there is one film of that name and it is from the owner's country. Read the list that it prints before you publish.
 */
import { readFile, writeFile } from "node:fs/promises";
import { getMaker } from "../src/content/film-makers.ts";
import { shortTitle, type Film } from "../src/lib/cinema.ts";
import { yearInTitle } from "../src/lib/year-in-title.ts";

const { films } = JSON.parse(await readFile(new URL("../src/data/films.json", import.meta.url), "utf8")) as { films: Film[] };
const open = films.filter((f) => !yearInTitle(f.title) && !["nollywood", "shorts"].includes(getMaker(f.by)?.room ?? ""));
const title = (s: string) => s.toLowerCase().replace(/(^|[\s(-])\p{L}/gu, (l) => l.toUpperCase());
const names = (f: Film) => {
  const name = shortTitle(f.title).split(/\s*[([]/)[0].replace(/\s+(hindi dubbed|full movie|movie hindi).*$/i, "").replace(/["\\]/g, "").trim();
  return name.length < 2 ? [] : [...new Set([name, title(name), name.replaceAll("'", "’")])];
};
type Known = { film: string; year: number; minutes?: number; countries: string };
const known = new Map<string, Known[]>();
const all = [...new Set(open.flatMap(names))];
for (let i = 0; i < all.length; i += 200) {
  const query = `SELECT ?l ?f (MIN(YEAR(?d)) AS ?y) (SAMPLE(?m) AS ?minutes) (GROUP_CONCAT(DISTINCT ?c) AS ?cc) WHERE {
    VALUES ?l { ${all.slice(i, i + 200).map((n) => `"${n}"@en`).join(" ")} } ?f rdfs:label|skos:altLabel ?l ; wdt:P31/wdt:P279? wd:Q11424 ; wdt:P577 ?d .
    OPTIONAL { ?f wdt:P2047 ?m } OPTIONAL { ?f wdt:P495/wdt:P297 ?c } } GROUP BY ?l ?f`;
  const res = await fetch("https://query.wikidata.org/sparql", { method: "POST", body: new URLSearchParams({ query }), headers: { "User-Agent": "film-list-builder/1.0", Accept: "application/sparql-results+json" }, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`Wikidata: ${res.status}`);
  for (const b of ((await res.json()) as { results: { bindings: Record<string, { value: string }>[] } }).results.bindings)
    known.set(b.l.value, [...(known.get(b.l.value) ?? []), { film: b.f.value, year: Number(b.y.value), minutes: b.minutes && Number(b.minutes.value), countries: b.cc.value }]);
}
/** Under the name of another film, or perhaps so: a dubbed one, and "Drive", of which there are two that are as long. */
const WRONG = /^(Badle Ki Aag Full Movie \| Pavan Surya|Drive \| Full Movie$)/;
const years: Record<string, number> = {};
for (const f of open) {
  if (WRONG.test(f.title)) continue;
  const same = [...new Map(names(f).flatMap((n) => known.get(n) ?? []).map((k) => [k.film, k])).values()];
  const indian = getMaker(f.by)?.room === "india";
  const home = (k: Known) => (indian ? k.countries.includes("IN") : /US|GB|CA|IT|DE/.test(k.countries));
  const possible = same.filter((k) => home(k) && (!k.minutes || Math.abs(k.minutes - f.seconds / 60) <= 8));
  const fits = possible.some((k) => k.minutes) ? possible : [];
  const only = same.length === 1 && home(same[0]) && !same[0].minutes ? same : [];
  const sure = new Set((fits.length ? fits : only).map((k) => k.year));
  const [year] = sure;
  if (sure.size === 1 && year <= Number(f.at.slice(0, 4))) years[f.id] = year;
}
console.log(`${Object.keys(years).length} years found for ${open.length} films without one`);
for (const f of open) if (years[f.id]) console.log(`${years[f.id]} ${f.by} | ${shortTitle(f.title)}`);
await writeFile(process.argv[2], JSON.stringify(years) + "\n");
