/**
 * Finds out which title in the big film lists each of our whole films and series is, so that it gets its poster, story
 * and cast (src/data/watch.json: number, name and year). Asks our own server, so no key is needed, and works with Trakt as well as TMDB.
 *   node scripts/match-titles.mts           films and series that have no number yet
 *   node scripts/match-titles.mts --all     everything again
 *
 * A wrong film under a poster is worse than none. So the name has to be the same, and besides it an actor, the year or
 * the length. What is still wrong goes into src/content/title-matches.json: a number, or null for "none of them".
 */
import { readFile, writeFile } from "node:fs/promises";
import { SITE_URL } from "../src/config/site.ts";
import { fits, namesOf, seriesName, type Candidate } from "../src/lib/match-title.ts";
import { getMaker } from "../src/content/film-makers.ts";
import { getSeriesMaker } from "../src/content/series-makers.ts";
import type { Film } from "../src/lib/cinema.ts";
import { plainName, type Series } from "../src/lib/series.ts";
import type { Found, TitleDetail } from "../src/lib/titles.ts";
import type { WatchList } from "../src/lib/watch.ts";
import { yearInTitle } from "../src/lib/year-in-title.ts";

const SITE = process.env.SITE ?? SITE_URL;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
async function ask<T>(path: string): Promise<T | null> {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(`${SITE}/api/titles/${path}`, { headers: { "User-Agent": "film-list-builder/1.0" }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (res?.ok) return (await res.json()) as T;
    if (res?.status === 404) return null;
    await wait(3000 * (i + 1));
  }
  throw new Error(`No answer for ${path}`);
}
const data = async <T,>(name: string) => JSON.parse(await readFile(new URL(`../src/${name}`, import.meta.url), "utf8")) as T;
const [{ films }, { films: classics }, { series: allSeries }, leftOut, names, years, fixed, before] = await Promise.all([
  data<{ films: Film[] }>("data/films.json"),
  data<{ films: Film[] }>("data/classics.json"),
  data<{ series: Series[] }>("data/series.json"),
  data<string[]>("content/left-out-series.json"),
  data<Record<string, string>>("content/series-names.json"),
  data<Record<string, number>>("data/film-years.json"),
  data<Record<string, number | null>>("content/title-matches.json"),
  data<WatchList>("data/watch.json").catch((): WatchList => ({ films: {}, series: {} })),
]);
const series = allSeries.filter((s) => !leftOut.includes(s.slug)).map((s) => ({ ...s, name: names[s.slug] ?? plainName(s.name) }));
const all = process.argv.includes("--all");
const result: WatchList = { films: {}, series: {} };

async function candidates(names: string[], kind: "movie" | "tv"): Promise<Candidate[]> {
  const ids = new Set<number>();
  for (const name of names) {
    const found = await ask<Found>(`search?q=${encodeURIComponent(name.slice(0, 80))}`);
    for (const t of found?.titles ?? []) if (t.kind === kind && namesOf(t.title).some((n) => names.includes(n))) ids.add(t.id);
  }
  const list: Candidate[] = [];
  for (const id of [...ids].slice(0, 6)) {
    const t = await ask<TitleDetail>(`${kind}/${id}`);
    if (t) list.push({ id, title: t.title, date: t.date, minutes: t.minutes, cast: t.cast.map((c) => c.name), on: t.on, poster: !!t.poster });
  }
  return list;
}
const jobs: (() => Promise<void>)[] = [
  ...[...classics, ...films].map((f) => async () => {
    const put = (t: { id: number; title: string; date?: string }) => (result.films[f.id] = { id: t.id, name: t.title, ...(t.date && { year: Number(t.date.slice(0, 4)) }) });
    if (f.id in fixed) {
      const t = fixed[f.id] && (await ask<TitleDetail>(`movie/${fixed[f.id]}`));
      return void (t && put(t));
    }
    if (!all && before.films[f.id]) return void (result.films[f.id] = before.films[f.id]);
    const fresh = getMaker(f.by)?.room === "nollywood";
    const sure = yearInTitle(f.title) ?? years[f.id];
    const year = sure ?? (fresh ? Number(f.at.slice(0, 4)) : undefined);
    const found = fits({ title: f.title, minutes: f.seconds / 60, year, guessed: !sure || fresh, posted: classics.includes(f) ? undefined : f.at }, await candidates(namesOf(f.title), "movie"));
    // A page without a poster is no better than the picture of the video.
    if (found?.poster) {
      put(found);
      console.log(`film | ${f.by} | ${f.title.slice(0, 70)} | ${found.title} (${found.date?.slice(0, 4)}) ${found.id} | ${found.why}`);
    }
  }),
  ...series.map((s) => async () => {
    const { name, season } = seriesName(s.name);
    const known = s.slug in fixed ? fixed[s.slug] : all ? undefined : before.series[s.slug]?.id;
    const put = (id: number) => (result.series[s.slug] = { id, ...(season && { season }) });
    if (known !== undefined) return void (known && put(known));
    const list = await candidates(namesOf(name), "tv");
    const owner = getSeriesMaker(s.by)?.name.toLowerCase() ?? "";
    const right = list.filter((c) => c.on && (owner.includes(c.on.toLowerCase()) || c.on.toLowerCase().includes(owner)));
    if (right.length === 1) put(right[0].id);
    // The others somebody has to look at.
    console.log(`series | ${s.by} | ${s.name} | ${right.length === 1 ? `${right[0].title} ${right[0].id}` : `? ${list.map((c) => `${c.title} ${c.date?.slice(0, 4)} ${c.on} ${c.id}`).join("; ")}`}`);
  }),
];
let next = 0;
await Promise.all(Array.from({ length: 8 }, async () => { while (next < jobs.length) await jobs[next++](); }));
const sorted = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
console.log(`${Object.keys(result.films).length} of ${films.length + classics.length} films, ${Object.keys(result.series).length} of ${series.length} series`);
if (Object.keys(result.films).length < Object.keys(before.films).length / 2) throw new Error("Far fewer than before. The old list stays.");
await writeFile(new URL("../src/data/watch.json", import.meta.url), JSON.stringify({ films: sorted(result.films), series: sorted(result.series) }) + "\n");
