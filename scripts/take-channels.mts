/**
 * Puts the result of the workflow "Channels" on the site, and says what changes. See README.md.
 * git fetch origin checked && git show FETCH_HEAD:channels.json | npm run data:channels
 *
 * Then it adds what the workflow "Watch channels" saw in a real browser. With --watched it does only that. Channels that
 * show their newest programs stay: scripts/take-programs.mts looks after them.
 */
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import type { Channel } from "../src/lib/channel-rules.ts";
import { isForOneVisit, tidy } from "../src/lib/proof.ts";
import { applyWatched, onlyPrograms, type Watched } from "../src/lib/watched.ts";
import { writeChannels } from "./write-channels.mts";

const read = async (path: string) => JSON.parse(await readFile(new URL(`../src/${path}`, import.meta.url), "utf8")) as unknown;

const { watchedAt: usedAt = "" } = (await read("data/channels.json")) as { watchedAt?: string };
/** The newest test. --from=BRANCH takes one that was started on another branch than main. */
const from = process.argv.find((a) => a.startsWith("--from="))?.slice(7) ?? "watched";
execFileSync("git", ["fetch", "-q", "origin", from]);
const test = JSON.parse(execFileSync("git", ["show", "FETCH_HEAD:watched.json"], { encoding: "utf8", maxBuffer: 1e8 })) as { syncedAt: string; channels: Record<string, Watched> };
function seen<C extends Channel>(list: C[], isNew: (c: C) => boolean = () => false): C[] {
  // Marks count tests, so the same test never counts twice for a channel on the site.
  const results = Object.fromEntries(list.flatMap((c) => (test.channels[c.id] && (isNew(c) || (test.channels[c.id].at ?? test.syncedAt) > usedAt) ? [[c.id, test.channels[c.id]]] : [])));
  console.log(`${Object.keys(results).length} of them were watched since the last time`);
  const { channels, gone } = applyWatched(list, results, isNew);
  console.log(`NO PICTURE ${gone.length}: ${gone.map(({ c, why }) => `${c.id} (${why})`).join(", ")}`);
  console.log(`${channels.filter((c) => c.doubt).length} are in doubt, ${channels.filter((c) => c.home).length} play at home only`);
  return channels;
}
if (process.argv.includes("--watched")) {
  const now = (await read("data/channels.json")) as { syncedAt: string; channels: Channel[] };
  const channels = seen(now.channels);
  console.log(`${now.channels.length} channels before, ${channels.length} now`);
  await writeChannels({ syncedAt: now.syncedAt, watchedAt: test.syncedAt, channels });
  process.exit(0);
}

let input = "";
for await (const chunk of process.stdin) input += String(chunk);
const { syncedAt, channels: all, asked = {}, others = {}, failed = {} } = JSON.parse(input) as { syncedAt: string; channels: (Channel & { says?: string })[]; asked?: Record<string, string>; others?: Record<string, string>; failed?: Record<string, string> };
const leftOut = new Set((await read("content/left-out.json")) as string[]);
const old = ((await read("data/channels.json")) as { channels: Channel[] }).channels;
const featured = (await read("content/featured.json")) as string[];
const official = new URL("../data/official.json", import.meta.url);
const known = JSON.parse(await readFile(official, "utf8")) as { asked?: Record<string, string>; missed?: Record<string, string>; silent?: Record<string, string> };
const wrong = (await read("content/wrong-streams.json")) as string[];
const before = new Map(old.map((c) => [c.id, c]));
const isWrong = (c: Channel) => wrong.some((w) => c.url.includes(w));
/** Showed a picture in a real browser in the last two days. That says more than a computer that only asks for the playlist. */
const shown = (c: Channel) => {
  const w = test.channels[c.id];
  return !!w?.ok && !!w.lines && Date.parse(syncedAt) - Date.parse(w.at ?? test.syncedAt) < 2 * 86_400_000;
};
/** Another address can be a sister station's, so a channel only gets it when its own does not play on two days in a row. */
const moved = all.flatMap((c) => {
  const was = before.get(c.id);
  const stays = was?.url && !was.home && !was.doubt && tidy(was.url) !== tidy(c.url) && !isForOneVisit(was.url) && !isWrong(was) && !((known.missed?.[c.id] ?? syncedAt) < syncedAt);
  return stays ? [was] : [];
});
const stay = new Map(moved.map((c) => [c.id, c]));
const checked: (Channel & { says?: string })[] = all.map((c) => stay.get(c.id) ?? c).filter((c) => !isForOneVisit(c.url) && !isWrong(c)).map((c) => ({ ...c, url: tidy(c.url) }));
/** One bad day at a server, or one that is asked too often, is no reason to go. A channel that does not play on two days in a row leaves. */
const answered = new Set(checked.map((c) => c.id));
const again = old.filter((c) => {
  if (answered.has(c.id) || !(c.id in failed) || isForOneVisit(c.url) || isWrong(c)) return false;
  return shown(c) || (!((known.missed?.[c.id] ?? syncedAt) < syncedAt) && /^(does not answer|is not a playlist|is a recording|403|404|429|5\d\d)$/.test(failed[c.id]));
});
const onSite = new Set(old.map((c) => c.id));
/** What earlier tests in a browser found out about the same stream still holds. Its newest programs stay too, until it is live at YouTube. */
const marked = <C extends Channel>(c: C): C => {
  const was = before.get(c.id);
  if (!was) return c;
  const spare = was.programs && !c.video && !c.twitch ? { tube: was.tube, programs: true as const } : {};
  if (was.url !== c.url || was.video) return { ...c, ...spare };
  return { ...c, ...spare, ...(was.doubt && { doubt: true as const }), ...(was.home && { home: true as const }), ...(was.native && { native: true as const }) };
};
const programs = old.filter((c) => c.programs && !answered.has(c.id) && !again.includes(c)).map(onlyPrograms);
const next: (Channel & { says?: string })[] = seen([...checked, ...again, ...programs].filter((c) => !leftOut.has(c.id)).map(marked), (c) => !onSite.has(c.id));
const ids = new Set(next.map((c) => c.id));
const oldIds = new Set(old.map((c) => c.id));

for (const c of next.filter((c) => !oldIds.has(c.id))) console.log(`NEW ${c.country} ${c.id} | ${c.name} | ${c.categories.join()} | ${c.site} | ${c.twitch ? `Twitch ${c.twitch}` : c.video ? `YouTube ${c.says}` : new URL(c.url).host}${c.home ? " | home only" : ""}`);
for (const [ids, says] of Object.entries(others)) console.log(`OTHER NAME ${ids} | ${says}`);
const gone = old.filter((c) => !ids.has(c.id));
console.log(`GONE ${gone.length}: ${gone.map((c) => c.id).join(", ")}`);
console.log(`SECOND CHANCE ${again.length}: ${again.map((c) => c.id).join(", ")}`);
console.log(`KEPT ITS ADDRESS ${moved.length}: ${moved.map((c) => c.id).join(", ")}`);
console.log("FEATURED BUT GONE:", featured.filter((id) => !ids.has(id)).join(", ") || "none");
console.log(`${old.length} channels before, ${next.length} now, from ${new Set(next.map((c) => c.country)).size} countries`);
if (next.length < old.length * 0.8 && !process.argv.includes("--anyway")) throw new Error("A fifth of the channels would go. Nothing was changed.");
await writeChannels({ syncedAt, watchedAt: test.syncedAt, channels: next.map((c) => ({ ...c, says: undefined })) });
// New ones whose own stream shows no picture are looked up at YouTube the next time.
const silent = { ...known.silent };
for (const c of checked) if (c.url && test.channels[c.id]) {
  if (ids.has(c.id)) delete silent[c.id];
  else silent[c.id] = syncedAt;
}
const missed = Object.fromEntries([...again, ...moved].map((c) => [c.id, syncedAt]));
await writeFile(official, JSON.stringify({ ...known, asked: { ...known.asked, ...asked }, missed, silent }, null, 1) + "\n");
