/**
 * Lists films that came to cinemas or streaming in the last three months, or come within two weeks, with those first that
 * most people look up on Wikipedia, the films of the year that earned most, and the trailers that most people watch now.
 * Wikidata and the reading figures are CC0. KinoCheck gives its trailers free of charge (kinocheck.com/api-terms-of-use).
 * No key needed: node scripts/box-office.mts OUTPUT
 */
import { readFile, writeFile } from "node:fs/promises";
import { highestGrossing, isAbout, plainTitle, type BoxOffice, type Earner, type HotTrailer, type Ticket } from "../src/lib/box-office.ts";
import type { Film } from "../src/lib/cinema.ts";
import type { ServiceId } from "../src/lib/streaming.ts";
import { getMaker } from "../src/content/film-makers.ts";

const DAY = 86_400_000;
const PER_SERVICE = 48;
const now = Date.now();
const day = (at: number) => new Date(at).toISOString().slice(0, 10);
const headers = { "User-Agent": "film-list-builder/1.0", Accept: "application/json" };
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Wikidata writes "some time in 2026" as 1 January 2026. ?day is only there when the day is really known. */
const exact = (p: string) => `OPTIONAL { ?f p:${p}/psv:${p} [ wikibase:timeValue ?d ; wikibase:timePrecision ?${p} ] . FILTER(?${p} >= 11) }`;
const query = `SELECT ?t (MIN(?d) AS ?first) (MIN(IF(BOUND(?P577), ?d, ?none)) AS ?day) (SAMPLE(?yt) AS ?trailer) (SAMPLE(?nf) AS ?netflix) WHERE {
  ?f wdt:P577 ?d . FILTER(?d >= "${day(now - 95 * DAY)}T00:00:00Z"^^xsd:dateTime && ?d <= "${day(now + 14 * DAY)}T00:00:00Z"^^xsd:dateTime)
  VALUES ?k { wd:Q11424 wd:Q202866 wd:Q24862 wd:Q506240 wd:Q29168811 wd:Q24869 } ?f wdt:P31 ?k .
  ?a schema:about ?f ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?t .
  FILTER NOT EXISTS { ?f wdt:P577 ?old . FILTER(?old < "${day(now - 300 * DAY)}T00:00:00Z"^^xsd:dateTime) }
  ${exact("P577")} OPTIONAL { ?f wdt:P1651 ?yt } OPTIONAL { ?f wdt:P1874 ?nf }
} GROUP BY ?t`;
type Row = Record<"t" | "first" | "day" | "trailer" | "netflix" | "on" | "kinds", { value: string } | undefined>;
async function ask(query: string): Promise<Row[]> {
  const res = await fetch(`https://query.wikidata.org/sparql?${new URLSearchParams({ query, format: "json" })}`, { headers, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`Wikidata: ${res.status}`);
  return ((await res.json()) as { results: { bindings: Row[] } }).results.bindings;
}
const rows = await ask(query);
await wait(2000);
/** The services in Wikidata. HBO and HBO Max are one here. */
const ITEMS: [item: string, id: ServiceId][] = [["Q907311", "netflix"], ["Q65359104", "hbo"], ["Q23633", "hbo"], ["Q4740856", "prime"], ["Q54958752", "disney"], ["Q62446736", "apple"], ["Q1630304", "hulu"], ["Q27903045", "paramount"], ["Q67765302", "peacock"]];
const streamed = await ask(`SELECT ?t (MIN(?d) AS ?first) (MIN(IF(BOUND(?P577) || BOUND(?P580), ?d, ?none)) AS ?day) (SAMPLE(?yt) AS ?trailer) (SAMPLE(?nf) AS ?netflix) (GROUP_CONCAT(DISTINCT ?s) AS ?on) (GROUP_CONCAT(DISTINCT ?kind) AS ?kinds) WHERE {
  VALUES (?w ?s) { ${ITEMS.map(([item, id]) => `(wd:${item} "${id}")`).join(" ")} } ?f (wdt:P750|wdt:P449) ?w .
  VALUES (?k ?kind) { (wd:Q11424 "film") (wd:Q202866 "film") (wd:Q24862 "film") (wd:Q506240 "film") (wd:Q29168811 "film") (wd:Q24869 "film") (wd:Q5398426 "series") (wd:Q1259759 "series") (wd:Q526877 "series") (wd:Q581714 "series") (wd:Q63952888 "series") } ?f wdt:P31 ?k .
  ?f (wdt:P577|wdt:P580) ?d . FILTER(?d >= "${day(now - 365 * DAY)}T00:00:00Z"^^xsd:dateTime && ?d <= "${day(now + 60 * DAY)}T00:00:00Z"^^xsd:dateTime)
  ?a schema:about ?f ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?t .
  FILTER NOT EXISTS { ?f (wdt:P577|wdt:P580) ?old . FILTER(?old < "${day(now - 400 * DAY)}T00:00:00Z"^^xsd:dateTime) }
  ${exact("P577")} ${exact("P580")} OPTIONAL { ?f wdt:P1651 ?yt } OPTIONAL { ?f wdt:P1874 ?nf }
} GROUP BY ?t`);

// One small question for each day, slowly. The figures of the last day come late.
const reads = new Map<string, number>();
let days = 0;
for (let back = 1; back <= 9 && days < 7; back++) {
  const once = () => fetch(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/${day(now - back * DAY).replaceAll("-", "/")}`, { headers, signal: AbortSignal.timeout(12_000) }).catch(() => null);
  // Silence is worth a second try. "Not there yet" is not.
  const answer = (await once()) ?? (await once());
  if (answer?.ok) {
    days++;
    const { items } = (await answer.json()) as { items: { articles: { article: string; views: number }[] }[] };
    for (const a of items[0].articles) {
      const name = a.article.replaceAll("_", " ");
      reads.set(name, (reads.get(name) ?? 0) + a.views);
    }
  }
  await wait(1500);
}
if (days < 3) throw new Error("Hardly any reading figures. The old list stays.");

const read = async (url: string): Promise<Film[]> => fetch(url, { signal: AbortSignal.timeout(15_000) }).then(async (r) => (r.ok ? ((await r.json()) as { films: Film[]; older?: Film[] }) : null), () => null).then((l) => [...(l?.films ?? []), ...(l?.older ?? [])]);
const ours = [
  ...(await read("https://raw.githubusercontent.com/mosesadera777-dev/atlas-tv/trailers/trailers.json")),
  ...(JSON.parse(await readFile(new URL("../src/data/trailers.json", import.meta.url), "utf8")) as { films: Film[] }).films,
];
/**
 * Anyone can write into Wikidata, and some put addresses of pirate sites there. So its websites are not used at all, and a
 * trailer only from these official channels, which we looked at ourselves.
 */
const OFFICIAL = ["marvel", "FocusFeatures", "Netflix", "WorldOfRamayana", "TheHungerGamesMovies", "AmazonMGMStudios", "LAIKAStudios", "coyoteacmemovie", "disneyanimation", "paramountpictures", "UniversalPictures"].map((h) => h.toLowerCase());
/** YouTube says who posted a video, or that it cannot be shown on other sites. */
async function posted(id: string): Promise<{ from: string; title: string } | null> {
  const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { signal: AbortSignal.timeout(10_000) }).catch(() => null);
  if (!r?.ok) return null;
  const video = (await r.json()) as { author_name: string; author_url: string; title: string };
  const handle = video.author_url.split("/@")[1]?.toLowerCase();
  if (OFFICIAL.includes(handle)) return { from: video.author_name, title: video.title };
  console.log(`Not on the list of official channels: ${video.author_url} "${video.title}"`);
  return null;
}
async function ticket(row: Row): Promise<Ticket> {
  const wiki = row.t!.value;
  const title = plainTitle(wiki);
  const film: Ticket = { title, date: (row.day ?? row.first!).value.slice(0, 10), ...(!row.day && { vague: true }), reads: reads.get(wiki) ?? 0, wiki };
  // First the studios we follow ourselves, whose newest trailer it is.
  const own = ours.filter((t) => getMaker(t.by) && isAbout(t.title, title)).sort((a, b) => b.at.localeCompare(a.at))[0];
  const isTrailer = /trailer|teaser/i;
  if (own) Object.assign(film, { trailer: own.id, from: getMaker(own.by)!.name, ...(!isTrailer.test(own.title) && { clip: true }) });
  else if (row.trailer && /^[\w-]{11}$/.test(row.trailer.value)) {
    const video = await posted(row.trailer.value);
    if (video) Object.assign(film, { trailer: row.trailer.value, from: video.from, ...(!isTrailer.test(video.title) && { clip: true }) });
  }
  if (row.netflix && /^\d+$/.test(row.netflix.value)) film.netflix = row.netflix.value;
  return film;
}
const films: Ticket[] = [];
for (const row of rows.filter((r) => reads.has(r.t!.value)).sort((a, b) => reads.get(b.t!.value)! - reads.get(a.t!.value)!).slice(0, 60)) films.push(await ticket(row));
// The most read first. The rest is in none of the daily lists, so the newest first.
const count = new Map<string, number>();
const streams: Ticket[] = [];
for (const row of streamed.sort((a, b) => (reads.get(b.t!.value) ?? 0) - (reads.get(a.t!.value) ?? 0) || b.first!.value.localeCompare(a.first!.value))) {
  const on = row.on!.value.split(" ") as ServiceId[];
  if (on.every((s) => (count.get(s) ?? 0) >= PER_SERVICE)) continue;
  for (const s of on) count.set(s, (count.get(s) ?? 0) + 1);
  streams.push({ ...(await ticket(row)), on, ...(row.kinds!.value.includes("series") && { series: true }) });
}
for (const s of streams) console.log(`${s.on} ${s.reads} ${s.date} ${s.title}${s.series ? " (series)" : ""} | ${s.trailer ?? "no trailer"} ${s.from ?? ""}`);
console.log([...count].join(" "), `${streams.filter((s) => s.trailer).length} of ${streams.length} with a trailer`);
for (const f of films) console.log(`${f.reads} ${f.date} ${f.title} | ${f.trailer ?? "no trailer"} ${f.from ?? ""}${f.netflix ? " | Netflix" : ""}`);
console.log(`${films.length} films, ${films.filter((f) => f.trailer).length} with a trailer, ${days} days`);
if (films.length < 10) throw new Error("Too few films. The old list stays.");
/** The page is still good without these two, so an error here stops nothing. */
const optional = <T,>(name: string, make: () => Promise<T | undefined>) => make().catch((e: Error) => void console.log(`${name}: ${e.message}`));
async function json<T>(url: string, more = 3): Promise<T> {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
  if (res.status === 429 && more > 0) {
    // As long as they say, and longer every time.
    await wait(Math.min(Math.max(Number(res.headers.get("Retry-After")) || 0, 15 * (4 - more)), 90) * 1000);
    return json(url, more - 1);
  }
  if (!res.ok) throw new Error(`refused with ${res.status}`);
  return (await res.json()) as T;
}
async function earners(year: number): Promise<BoxOffice["year"]> {
  const page = await json<{ parse?: { wikitext: string } }>(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ format: "json", formatversion: "2", action: "parse", prop: "wikitext", redirects: "1", page: `${year} in film` })}`);
  const films: Earner[] = highestGrossing(page.parse?.wikitext ?? "").slice(0, 10);
  // In the first weeks of a year its own list is still empty.
  if (films.length < 10) return new Date(now).getUTCMonth() < 3 && year === new Date(now).getUTCFullYear() ? earners(year - 1) : undefined;
  const numbers = (await ask(`SELECT ?t (SAMPLE(?id) AS ?first) WHERE { VALUES ?t { ${films.map((f) => `${JSON.stringify(f.wiki)}@en`).join(" ")} } ?a schema:name ?t ; schema:isPartOf <https://en.wikipedia.org/> ; schema:about ?f . ?f wdt:P4947 ?id } GROUP BY ?t`)) as Row[];
  const tmdb = new Map(numbers.map((r) => [r.t!.value, Number(r.first!.value)]));
  return { year, films: films.map((f) => ({ ...f, ...(tmdb.get(f.wiki) && { tmdb: tmdb.get(f.wiki) }) })) };
}
/** KinoCheck often has several trailers of one film. The one most watched is enough. */
async function hotTrailers(): Promise<HotTrailer[] | undefined> {
  type Video = { youtube_video_id: string; published: string; resource: { type: string; tmdb_id: number | null } | null };
  const at = "https://api.kinocheck.com";
  const list = Object.entries(await json<Record<string, Video>>(`${at}/trailers/trending?language=en&limit=40`)).flatMap(([k, v]) => (/^\d+$/.test(k) ? [v] : []));
  const found = new Map<number, HotTrailer>();
  for (const v of list) {
    const about = v.resource;
    if (!about?.tmdb_id || found.has(about.tmdb_id) || !/^[\w-]{11}$/.test(v.youtube_video_id) || found.size >= 18) continue;
    const kind = about.type === "show" ? "tv" : "movie";
    await wait(400);
    const { title } = await json<{ title?: string }>(`${at}/${kind === "tv" ? "shows" : "movies"}?tmdb_id=${about.tmdb_id}&language=en`);
    // YouTube says whether other sites may show it.
    const free = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${v.youtube_video_id}`, { signal: AbortSignal.timeout(10_000) }).then((r) => r.ok, () => false);
    if (title && free) found.set(about.tmdb_id, { id: v.youtube_video_id, kind, tmdb: about.tmdb_id, title, at: v.published.slice(0, 10) });
  }
  return found.size >= 6 ? [...found.values()] : undefined;
}
const before = await optional("The last list", () => json<BoxOffice>("https://raw.githubusercontent.com/mosesadera777-dev/atlas-tv/box-office/box-office.json"));
const [year = before?.year, hot = before?.hot] = await Promise.all([optional("Films of the year", () => earners(new Date(now).getUTCFullYear())), optional("KinoCheck", hotTrailers)]);
for (const f of year?.films ?? []) console.log(`${year!.year}: ${f.title} ${f.gross} ${f.tmdb}`);
for (const t of hot ?? []) console.log(`Trailer: ${t.title} ${t.at} ${t.id}`);
const result: BoxOffice = { syncedAt: new Date(now).toISOString(), films, ...(streams.length >= 40 && { streams }), ...(year && { year }), ...(hot && { hot }) };
await writeFile(process.argv[2], JSON.stringify(result) + "\n");
