/**
 * For countries where little plays, and for the best-known stations of all: looks at the YouTube channels of stations that
 * are not on the site, or not open to everybody, and notes which ones bring new programs. The site can show those one after
 * the other.
 * Runs on GitHub (workflow "Newest programs"): node scripts/programs.mts OUTPUT. Nothing is added here: see take-programs.mts.
 * About 4 of YouTube's 10,000 free units a day for each name. ONLY narrows it down: "TG MT" or "TVM.mt TVT.tg".
 */
import { readFile, writeFile } from "node:fs/promises";
import { COUNTRIES } from "../src/data/countries.ts";
import { fromRow, isListable, isOthers, reachOf, type Channel } from "../src/lib/channel-rules.ts";
import type { About, Listed } from "../src/lib/library-types.ts";
import { ENOUGH, type Found } from "../src/lib/programs.ts";
import { ask } from "./ask-worker.mts";
import { readDirectory } from "./directory.mts";

/** Names in all, and stations of each country. */
const MOST = Number(process.env.MOST || 750);
const EACH = 12;
/** Videos to look at, and as many broadcasts. */
const NEWEST = 20;
/** Shorter ones are trailers and clips. worker/live-now.ts passes over them too. */
const SHORTEST = 120;

const json = async <T,>(path: string) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8")) as T;
const [{ rows, blocked, known }, { channels }, guesses, official, main, notTheirs] = await Promise.all([
  readDirectory(),
  json<{ channels: Channel[] }>("src/data/channels.json"),
  json<Record<string, string[]>>("data/youtube-guesses.json"),
  json<{ youtube: Record<string, string[]> }>("data/official.json"),
  json<string[]>("src/content/main-stations.json"),
  json<string[]>("src/content/not-theirs.json"),
]);
const only = (process.env.ONLY ?? "").split(/[ ,]+/).filter(Boolean);
const site = new Map(channels.map((c) => [c.id, c]));
const isReligious = (c: { categories: string[] }) => c.categories.includes("religious");
const open = new Map<string, number>();
for (const c of channels) if (reachOf(c) === 0 && !isReligious(c)) open.set(c.country, (open.get(c.country) ?? 0) + 1);

/** Those that play for everybody need no programs. Those that show them already are looked at again. */
const wants = (c: Channel) => !!(c.home || c.doubt || c.programs);
/** What the website links to most often. "c/Name" is an old address that cannot be looked up. */
const firstName = (list: string[]) => list.find((name) => !name.startsWith("c/"));
/** What many websites link to is the channel of a parent company or a platform. */
const linked = new Map<string, number>();
for (const list of Object.values(official.youtube)) for (const name of new Set([list[0], firstName(list)])) if (name) linked.set(name, (linked.get(name) ?? 0) + 1);
const names = new Map<string, { name: string; by: Found["by"] }[]>();
const add = (id: string, name: string, by: Found["by"]) => {
  if (!/^(UC[\w-]{22}|@[\w.%-]{3,60}|(user|video)\/[\w.%-]{2,60})$/.test(name) || notTheirs.includes(name) || spoken.has(name)) return;
  const list = names.get(id) ?? [];
  if (!list.some((n) => n.name === name)) list.push({ name, by });
  names.set(id, list);
};
/** Sister channels often link to the channel of the best-known one. If that plays, theirs would show the same under a wrong name. */
const spoken = new Set([...Object.entries(official.youtube), ...Object.entries(guesses)].flatMap(([ids, list]) => (ids.split(" ").some((id) => site.has(id) && !wants(site.get(id)!)) ? list : [])));
for (const [id, list] of Object.entries(guesses)) for (const name of list.slice(0, 3)) add(id, name, "search");
for (const [ids, list] of Object.entries(official.youtube)) {
  const name = firstName(list);
  if (linked.get(list[0])! > 4 || (name && linked.get(name)! > 4)) continue;
  for (const id of ids.split(" ")) {
    if (name) add(id, name, "website");
    // Most channels kept their old name as their new one, but that is no proof.
    if (list[0].startsWith("c/")) add(id, `@${list[0].slice(2)}`, "search");
  }
}

/** The best-known stations first, then those whose own website names the channel, and last what was only guessed. */
const rank = (c: ReturnType<typeof fromRow>) => (main.includes(c.id) ? 0 : names.get(c.id)!.some((n) => n.by === "website") ? 1 : 2);
const weight = (c: ReturnType<typeof fromRow>) => (isReligious(c) ? 5 : c.categories.some((x) => x === "general" || x === "public") ? 1 : c.categories.includes("news") ? 2 : 3);
const wanted = [...names.keys()].flatMap((id) => {
  const row = rows.get(id);
  if (!row || !isListable(row, blocked) || isOthers(row.website)) return [];
  const c = fromRow(row);
  const on = site.get(id);
  return known.has(c.country) && (!on || wants(on)) ? [c] : [];
});
const each = Map.groupBy(wanted, (c) => c.country);
const order = COUNTRIES.map(({ code }) => code)
  .filter((code) => only.length === 0 || only.some((o) => o === code || rows.get(o)?.country === code))
  .sort((a, b) => (open.get(a) ?? 0) - (open.get(b) ?? 0))
  .flatMap((code) =>
    (each.get(code) ?? [])
      // Where enough plays, only the best-known stations are of interest.
      .filter((c) => (only.length === 0 ? (open.get(code) ?? 0) < ENOUGH || main.includes(c.id) : only.includes(code) || only.includes(c.id)))
      .sort((a, b) => Number(!site.get(a.id)?.programs) - Number(!site.get(b.id)?.programs) || rank(a) - rank(b) || weight(a) - weight(b))
      .slice(0, EACH)
  );
let spent = 0;
const asking = order.filter((c) => (spent += names.get(c.id)!.length) <= MOST);
console.log(`${wanted.length} stations have a name at YouTube. Asking about ${asking.length} of ${order.length}, from ${new Set(asking.map((c) => c.country)).size} countries`);

const groups = <T,>(list: T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));
/** Runs over all groups, a few at a time. One that fails costs only its own stations. */
async function all<T, R>(list: T[], make: (one: T) => Promise<R[]>): Promise<R[]> {
  const out: R[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      while (next < list.length) {
        const one = list[next++];
        out.push(...(await make(one).catch((e: Error) => (console.log("no answer:", e.message), []))));
      }
    })
  );
  return out;
}
const videoNames = [...new Set(asking.flatMap((c) => names.get(c.id)!.map((n) => n.name)).filter((n) => n.startsWith("video/")).map((n) => n.slice(6)))];
/** Whose channel a video is on, where nothing but a video was found. */
const owner = new Map((await all(groups(videoNames, 50), (ids) => ask<Listed[]>("library/videos", ids))).map((v) => [`video/${v.id}`, v.channel]));
const real = (name: string) => owner.get(name) ?? name;
const about = new Map((await all(groups([...new Set(asking.flatMap((c) => names.get(c.id)!.map((n) => real(n.name))))].filter((n) => !n.startsWith("video/")), 20), (list) => ask<About[]>("library/channels", list))).map((a) => [a.asked, a]));
console.log(`${about.size} channels exist`);

const tubes = [...new Set([...about.values()].map((a) => a.channel))];
/** The newest videos of a channel, and the recordings of its newest live broadcasts, which many news stations have instead. */
const newest = await all(
  tubes.flatMap((tube) => [[tube, ""], [tube, "", "live"]]),
  async (list) => (await ask<{ ids: string[] }>("library/uploads", list)).ids.slice(0, NEWEST)
);
const shelves = Map.groupBy(await all(groups([...new Set(newest)], 200), (ids) => ask<Listed[]>("library/videos", ids)), (v) => v.channel);

const host = (url = "") => url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0].toLowerCase();
const found: Record<string, Found> = {};
for (const c of asking) {
  const options = names.get(c.id)!.flatMap(({ name, by }): Found[] => {
    const a = about.get(real(name));
    if (!a) return [];
    const usable = (shelves.get(a.channel) ?? []).filter((v) => v.seconds >= SHORTEST && !v.allowed && (v.blocked?.length ?? 0) <= 20 && !v.blocked?.includes(c.country)).sort((x, y) => y.at.localeCompare(x.at));
    const lengths = usable.map((v) => v.seconds).sort((x, y) => x - y);
    return [
      {
        tube: a.channel,
        by,
        links: host(c.site) !== "" && a.about.toLowerCase().includes(host(c.site)),
        name: a.name,
        country: a.country,
        about: a.about.slice(0, 160),
        followers: a.subscribers,
        videos: a.videos,
        usable: usable.length,
        newest: usable[0]?.at.slice(0, 10) ?? "",
        minutes: Math.round((lengths[Math.floor(lengths.length / 2)] ?? 0) / 60),
        titles: usable.slice(0, 4).map((v) => v.title),
      },
    ];
  });
  // Of several names, the one that brings the newest programs.
  const [best] = options.sort((a, b) => Number(b.usable >= 5) - Number(a.usable >= 5) || b.newest.slice(0, 7).localeCompare(a.newest.slice(0, 7)) || b.followers - a.followers);
  if (best) found[c.id] = best;
}
await writeFile(process.argv[2], JSON.stringify({ syncedAt: new Date().toISOString().slice(0, 10), asked: asking.map((c) => c.id), found }, null, 1) + "\n");
console.log(`${Object.keys(found).length} stations looked at, ${Object.values(found).filter((f) => f.usable > 0).length} have programs that play on other sites`);
process.exit(0);
