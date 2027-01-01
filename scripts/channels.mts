/**
 * Makes the list of TV channels: collects every stream that provably comes from its broadcaster, tries each one the
 * way a visitor's browser would, and fills up with broadcasters that are live on YouTube around the clock.
 * Runs on GitHub (workflow "Channels"): node scripts/channels.mts OUTPUT
 * GitHub's computers are in the United States: a server that refuses them (403, 451) is taken to be open at home only.
 */
import { readFile, writeFile } from "node:fs/promises";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { SITE_ORIGIN, SITE_URL } from "../src/config/site.ts";
import { fromRow, isListable, isOthers, isOwnStream, type Channel } from "../src/lib/channel-rules.ts";
import { firstVariant } from "../src/lib/playlist.ts";
import { isForOneVisit, isLasting, tidy } from "../src/lib/proof.ts";
import { COUNTRIES, REGIONS } from "../src/data/countries.ts";
import { sameChannel } from "../src/lib/same-channel.ts";
import { PER_CALL, type OnAir } from "../src/lib/on-air.ts";
import { readDirectory } from "./directory.mts";

// Node gives up on an address after a quarter of a second. Servers on another continent need longer.
setDefaultAutoSelectFamilyAttemptTimeout(5_000);
const AT_ONCE = 40;
const PATIENCE = 15_000;
/** YouTube channels to ask about. Each costs about 3 of the 10,000 free units that YouTube gives the site a day. */
const ASK = Number(process.env.ASK ?? 700);
/** A continent to ask first. */
const FIRST = process.env.FIRST ?? "";
const goesFirst = new Set(COUNTRIES.filter((c) => FIRST && REGIONS[c.region] === FIRST).map((c) => c.code));
/** Countries with fewer channels than this also get those that are on YouTube for some hours a day. */
const FEW = 40;

const json = async <T,>(path: string) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8")) as T;
/** What the broadcasters' websites said. See scripts/find-official.mts. */
const official = await json<{ proven: Record<string, string[]>; seen: Record<string, string[]>; youtube: Record<string, string[]>; twitch?: Record<string, string>; asked: Record<string, string>; silent?: Record<string, string> }>("data/official.json");
const before = (await json<{ channels: Channel[] }>("src/data/channels.json")).channels;
const listed = new Set(before.map((c) => c.id));
const { rows, blocked, languages, known, entries } = await readDirectory();

const options = new Map<string, { url: string; part?: true }[]>();
const add = (id: string, address: string, part?: true) => {
  if (isForOneVisit(address)) return;
  const url = tidy(address);
  const list = options.get(id) ?? [];
  if (!list.some((o) => o.url === url)) list.push({ url, ...(part && { part }) });
  options.set(id, list);
};
const has = (c: { categories: string[] }, ...names: string[]) => names.some((n) => c.categories.includes(n));
const weight = (c: { categories: string[] }) => (has(c, "religious") ? 3 : c.categories.length === 0 || has(c, "public", "general") ? 0 : has(c, "news") ? 1 : 2);
/** Streams that websites play, but that are another channel or a sample, found by eye: parts of addresses, or the channels whose website plays another. */
const wrong = await json<string[]>("src/content/wrong-streams.json");
/** What more than two channels of a house play on their pages is one of them, and nothing says which. */
const shared = new Map<string, number>();
for (const urls of Object.values(official.seen)) for (const url of new Set(urls)) shared.set(url, (shared.get(url) ?? 0) + 1);
const listable = (id: string) => {
  const row = rows.get(id);
  return row && isListable(row, blocked) && known.has(fromRow(row).country) ? row : null;
};
for (const e of [...entries].sort((a, b) => Number(!!a.home) - Number(!!b.home))) if (isOwnStream(e.url, e.site)) add(e.id, e.url, e.part);
for (const e of entries) if (official.proven[e.id]?.includes(e.url) && !isOthers(e.site)) add(e.id, e.url, e.part);
// The second address of a player, "chunklist_w123", belongs to one visit at most servers.
for (const [id, urls] of Object.entries(official.seen)) if (listable(id) && !wrong.includes(id) && !isOthers(rows.get(id)!.website)) for (const url of urls) if (isLasting(url) && (listed.has(id) || !/chunklist_w\d/.test(url)) && shared.get(url)! <= 2 && !wrong.some((w) => url.includes(w))) add(id, url);

async function playlist(url: string): Promise<{ text: string; url: string; native?: true } | string> {
  try {
    const res = await fetch(url, { headers: { Origin: SITE_ORIGIN, Referer: `${SITE_ORIGIN}/` }, signal: AbortSignal.timeout(PATIENCE) });
    if (!res.ok) return String(res.status);
    const allowed = res.headers.get("access-control-allow-origin");
    // Then only the browser's own player can show it, which Chrome, Edge and Safari have and Firefox does not.
    const native = allowed !== "*" && allowed !== SITE_ORIGIN;
    if (!res.url.startsWith("https://")) return "is not encrypted";
    const text = await res.text();
    return text.trimStart().startsWith("#EXTM3U") ? { text, url: res.url, ...(native && { native }) } : "is not a playlist";
  } catch {
    return "does not answer";
  }
}
const NATIVE = "does not allow other sites";
async function problem(url: string): Promise<string | null> {
  let at = await playlist(url);
  if (typeof at === "string") return at;
  let { native } = at;
  const next = firstVariant(at.text, at.url);
  if (next) at = await playlist(next);
  if (typeof at === "string") return at;
  native ||= at.native;
  return at.text.includes("#EXT-X-ENDLIST") ? "is a recording" : native ? NATIVE : null;
}

/** `says` is for the person who looks through new channels. */
const chosen = new Map<string, Channel & { says?: string }>();
const failed: Record<string, string> = {};
async function choose(id: string) {
  const about = fromRow(rows.get(id)!);
  let refused: { url: string; part?: true } | undefined;
  let native: { url: string; part?: true } | undefined;
  let why = "";
  for (const option of options.get(id)!.slice(0, 6)) {
    let answer = await problem(option.url);
    if (answer === "does not answer") answer = await problem(option.url);
    if (!answer) return void chosen.set(id, { ...about, ...option, languages: languages.get(id) ?? [] });
    if (answer === "403" || answer === "451") refused ??= option;
    if (answer === NATIVE) native ??= option;
    why ||= answer;
  }
  if (native) return void chosen.set(id, { ...about, ...native, native: true, languages: languages.get(id) ?? [] });
  // An American channel that refuses a computer in America does not do so because of the country.
  if (refused && about.country !== "US") chosen.set(id, { ...about, ...refused, home: true, languages: languages.get(id) ?? [] });
  else failed[id] = why || "403";
}
// Those already on the site come first, so that a channel does not lose its stream to a second name for it.
const all = [...options.keys()].sort((a, b) => Number(listed.has(b)) - Number(listed.has(a)));
console.log(`${all.length} channels have a stream of their own`);
let next = 0;
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    while (next < all.length) {
      await choose(all[next++]);
      if (next % 200 === 0) console.log(`${next} tried, ${chosen.size} play`);
    }
  })
);
/** Some networks give one stream to several names. */
const urls = new Set<string>();
for (const [id, c] of [...chosen].sort(([a], [b]) => Number(listed.has(b)) - Number(listed.has(a)))) if (urls.has(c.url) || !urls.add(c.url)) chosen.delete(id);
const streams = chosen.size;
// Whether these are on the air shows the workflow "Watch channels": one without a picture is not added.
for (const [id, twitch] of Object.entries(official.twitch ?? {})) if (listable(id) && !chosen.has(id)) chosen.set(id, { ...fromRow(rows.get(id)!), url: "", twitch, languages: languages.get(id) ?? [] });

// YouTube, for channels without a stream that plays
const { ACTIONS_ID_TOKEN_REQUEST_URL: tokenUrl, ACTIONS_ID_TOKEN_REQUEST_TOKEN: tokenKey } = process.env;
const today = new Date().toISOString().slice(0, 10);
const askedNow: Record<string, string> = {};
/** On the air, but under a name that is not the channel's. For src/content/same-channel.json, if it is the same after all. */
const others: Record<string, string> = {};
if (tokenUrl && tokenKey) {
  /** What plays in its own country only is better seen at YouTube, which plays everywhere, if the station is there around the clock. */
  const homeOnly = new Set(before.filter((c) => c.home && !c.video).map((c) => c.id));
  /** Their stream answers, but the player of the site shows no picture. */
  const silent = new Set(Object.keys(official.silent ?? {}));
  const plays = (id: string) => chosen.has(id) && !chosen.get(id)!.home && !homeOnly.has(id) && !silent.has(id);
  const perCountry: Record<string, number> = {};
  for (const c of chosen.values()) perCountry[c.country] = (perCountry[c.country] ?? 0) + 1;
  const tubeOf = new Map(before.filter((c) => c.tube && !c.programs).map((c) => [c.tube!, c]));
  const same = new Set(await json<string[]>("src/content/same-channel.json"));
  /** The channel of a parent company or a platform, which many websites link to, is never that of one of them. */
  const linked = new Map<string, number>();
  /** Stations whose live stream at YouTube is for paying members. Their own website may still show it to everybody. */
  const membersOnly = new Set(await json<string[]>("src/content/members-only.json"));
  for (const [name] of Object.values(official.youtube)) linked.set(name, (linked.get(name) ?? 0) + 1);
  const wanted = Object.entries(official.youtube)
    .filter(([, [name]]) => linked.get(name)! <= 4 && !membersOnly.has(name))
    .flatMap(([ids, names]) => {
      const free = ids.split(" ").filter((id) => listable(id) && !plays(id)).map((id) => fromRow(rows.get(id)!)).sort((a, b) => weight(a) - weight(b) || a.name.length - b.name.length);
      return free.length === 0 ? [] : names.filter((n) => /^(UC[\w-]{22}|@[\w.%-]{3,60}|user\/[\w.%-]{2,60})$/.test(n)).slice(0, 1).map((name) => ({ list: free, c: free[0], name }));
    })
    // Once a day is enough: the answer costs units that the site needs.
    .filter((w) => official.asked[w.name] !== today)
    // Never asked first, then those asked longest ago.
    .sort((a, b) => (official.asked[a.name] ?? "").localeCompare(official.asked[b.name] ?? "") || weight(a.c) - weight(b.c));
  // One from each country in turn, those with the fewest channels first, so that small countries get their share.
  const queues = [...Map.groupBy(wanted.filter((w) => !goesFirst.has(w.c.country)), (w) => w.c.country)].sort(([a], [b]) => (perCountry[a] ?? 0) - (perCountry[b] ?? 0)).map(([, q]) => q);
  const order: typeof wanted = wanted.filter((w) => goesFirst.has(w.c.country)).slice(0, ASK);
  for (let i = 0; order.length < Math.min(ASK, wanted.length); i++) for (const q of queues) if (q[i] && order.length < ASK) order.push(q[i]);
  const byName = new Map(order.map((w) => [w.name, w.list]));
  const tubes = new Set<string>();
  // Those already on the site are asked again every day.
  for (const [tube, c] of tubeOf) {
    if (!listable(c.id) || plays(c.id)) continue;
    if (official.asked[tube] === today) tubes.add(chosen.set(c.id, c).get(c.id)!.tube!);
    else byName.set(tube, [c]);
  }
  // Stations with their newest programs may have begun to broadcast. Some of them each time, since nothing is lost meanwhile.
  const programs = before.filter((c) => c.programs && listable(c.id) && !plays(c.id) && !byName.has(c.tube!) && official.asked[c.tube!] !== today);
  for (const c of programs.sort((a, b) => (official.asked[a.tube!] ?? "").localeCompare(official.asked[b.tube!] ?? "")).slice(0, 200)) byName.set(c.tube!, [c]);
  const names = [...byName.keys()].reverse();
  const pass = async () => {
    const res = await fetch(`${tokenUrl}&audience=${encodeURIComponent(SITE_URL)}`, { headers: { Authorization: `Bearer ${tokenKey}` } });
    return `Bearer ${((await res.json()) as { value: string }).value}`;
  };
  let token = await pass();
  for (let i = 0; i < names.length; i += PER_CALL) {
    if (i % 300 === 0) token = await pass(); // it lasts five minutes
    const res = await fetch(`${SITE_URL}/api/on-air?any=1`, { method: "POST", headers: { Authorization: token, "Content-Type": "application/json" }, body: JSON.stringify(names.slice(i, i + PER_CALL)) }).catch(() => null);
    const group = names.slice(i, i + PER_CALL);
    if (!res?.ok) {
      const why = (await res?.text().catch(() => "")) ?? "";
      console.log("YouTube:", res?.status, why.startsWith("{") ? why : "");
      // No answer is no reason to take a channel off.
      for (const n of group) if (tubeOf.has(n)) chosen.set(tubeOf.get(n)!.id, tubeOf.get(n)!);
      if (res?.status === 403) token = await pass();
      await new Promise((done) => setTimeout(done, 2_000));
      continue;
    }
    const elsewhere = new Set<string>();
    for (const live of (await res.json()) as OnAir[]) {
      if (tubes.has(live.channel)) continue;
      const says = `${live.name}: ${live.title}`;
      const around = live.hours >= 10;
      if (!around && !tubeOf.has(live.asked) && !byName.get(live.asked)!.some((c) => (perCountry[c.country] ?? 0) < FEW)) continue;
      const c = byName.get(live.asked)!.find((c) => !plays(c.id) && !chosen.get(c.id)?.video && (same.has(c.id) || sameChannel([c.name, ...(rows.get(c.id)?.alt_names ?? "").split(";")], says)));
      if (!c) {
        elsewhere.add(live.asked);
        others[byName.get(live.asked)!.map((c) => c.id).join(" ")] = says;
        continue;
      }
      if ((live.allowed && !live.allowed.includes(c.country)) || live.blocked?.includes(c.country)) continue;
      const home = !!live.allowed || (live.blocked?.length ?? 0) > 20;
      if (chosen.has(c.id) && !silent.has(c.id) && (!around || home)) continue;
      tubes.add(live.channel);
      const about = fromRow(rows.get(c.id)!);
      chosen.set(c.id, { ...about, url: "", video: live.video, tube: live.channel, says, ...(!around && { part: true as const }), ...(home && { home }), languages: languages.get(c.id) ?? [] });
    }
    for (const n of group) if (!elsewhere.has(n)) askedNow[n] = today;
  }
  console.log(`YouTube: asked ${Object.keys(askedNow).length} of ${wanted.length}, ${tubes.size} are on the air around the clock, ${Object.keys(others).length} under another name`);
}

const channels = [...chosen.values()].sort((a, b) => a.country.localeCompare(b.country) || Number(!!a.home) - Number(!!b.home) || weight(a) - weight(b) || a.name.localeCompare(b.name));
const reasons = Object.entries(Object.groupBy(Object.values(failed), (w) => w)).map(([w, l]) => `${w}: ${l!.length}`);
console.log(`${channels.length} channels from ${new Set(channels.map((c) => c.country)).size} countries: ${streams} streams, ${channels.filter((c) => c.home).length} open at home only. Failed: ${reasons.join(", ")}`);
await writeFile(process.argv[2], JSON.stringify({ syncedAt: today, channels, failed, asked: askedNow, others }, null, 1) + "\n");
process.exit(0);
