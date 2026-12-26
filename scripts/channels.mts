/**
 * Makes the list of TV channels: collects every stream that provably comes from its broadcaster, tries each one the
 * way a visitor's browser would, and fills up with broadcasters that are live on YouTube around the clock.
 * Runs on GitHub (workflow "Channels"): node scripts/channels.mts OUTPUT
 * GitHub's computers are in the United States: a server that refuses them (403, 451) is taken to be open at home only.
 */
import { readFile, writeFile } from "node:fs/promises";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { SITE_ORIGIN, SITE_URL } from "../src/config/site.ts";
import { fromRow, isListable, isOwnStream, type Channel } from "../src/lib/channel-rules.ts";
import { firstVariant } from "../src/lib/playlist.ts";
import { PER_CALL, type OnAir } from "../src/lib/on-air.ts";
import { readDirectory } from "./directory.mts";

// Node gives up on an address after a quarter of a second. Servers on another continent need longer.
setDefaultAutoSelectFamilyAttemptTimeout(5_000);
const AT_ONCE = 40;
const PATIENCE = 15_000;
/** YouTube channels to ask about. Each costs about 3 of the 10,000 free units that YouTube gives the site a day. */
const ASK = Number(process.env.ASK ?? 700);

const json = async <T,>(path: string) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8")) as T;
/** What the broadcasters' websites said. See scripts/find-official.mts. */
const official = await json<{ proven: Record<string, string[]>; seen: Record<string, string[]>; youtube: Record<string, string[]> }>("data/official.json");
const before = (await json<{ channels: Channel[] }>("src/data/channels.json")).channels;
const { rows, blocked, languages, known, entries } = await readDirectory();

const SHORT_LIVED = /[?&](token|e|exp|expires?|hash|sig|signature|hdnts|hdnea|wmsAuthSign|nimblesessionid|st|md5|auth|key|policy)=/i;
const options = new Map<string, { url: string; part?: true }[]>();
const add = (id: string, url: string, part?: true) => {
  const list = options.get(id) ?? [];
  if (!list.some((o) => o.url === url)) list.push({ url, ...(part && { part }) });
  options.set(id, list);
};
const has = (c: { categories: string[] }, ...names: string[]) => names.some((n) => c.categories.includes(n));
const weight = (c: { categories: string[] }) => (has(c, "religious") ? 3 : c.categories.length === 0 || has(c, "public", "general") ? 0 : has(c, "news") ? 1 : 2);
const listable = (id: string) => {
  const row = rows.get(id);
  return row && isListable(row, blocked) && known.has(fromRow(row).country) ? row : null;
};
for (const e of [...entries].sort((a, b) => Number(!!a.home) - Number(!!b.home))) if (isOwnStream(e.url, e.site)) add(e.id, e.url, e.part);
for (const e of entries) if (official.proven[e.id]?.includes(e.url)) add(e.id, e.url, e.part);
for (const [id, urls] of Object.entries(official.seen)) if (listable(id)) for (const url of urls) if (!SHORT_LIVED.test(url)) add(id, url);

async function playlist(url: string): Promise<{ text: string; url: string } | string> {
  try {
    const res = await fetch(url, { headers: { Origin: SITE_ORIGIN, Referer: `${SITE_ORIGIN}/` }, signal: AbortSignal.timeout(PATIENCE) });
    if (!res.ok) return String(res.status);
    const allowed = res.headers.get("access-control-allow-origin");
    if (allowed !== "*" && allowed !== SITE_ORIGIN) return "does not allow other sites";
    if (!res.url.startsWith("https://")) return "is not encrypted";
    const text = await res.text();
    return text.trimStart().startsWith("#EXTM3U") ? { text, url: res.url } : "is not a playlist";
  } catch {
    return "does not answer";
  }
}
async function problem(url: string): Promise<string | null> {
  let at = await playlist(url);
  if (typeof at === "string") return at;
  const next = firstVariant(at.text, at.url);
  if (next) at = await playlist(next);
  if (typeof at === "string") return at;
  return at.text.includes("#EXT-X-ENDLIST") ? "is a recording" : null;
}

/** `says` is for the person who looks through new channels. */
const chosen = new Map<string, Channel & { says?: string }>();
const failed: Record<string, string> = {};
async function choose(id: string) {
  const about = fromRow(rows.get(id)!);
  let refused: { url: string; part?: true } | undefined;
  let why = "";
  for (const option of options.get(id)!.slice(0, 6)) {
    let answer = await problem(option.url);
    if (answer === "does not answer") answer = await problem(option.url);
    if (!answer) return void chosen.set(id, { ...about, ...option, languages: languages.get(id) ?? [] });
    if (answer === "403" || answer === "451") refused ??= option;
    why ||= answer;
  }
  if (refused) chosen.set(id, { ...about, ...refused, home: true, languages: languages.get(id) ?? [] });
  else failed[id] = why;
}
const all = [...options.keys()];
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
for (const [id, c] of chosen) if (urls.has(c.url) || !urls.add(c.url)) chosen.delete(id);
const streams = chosen.size;

// YouTube, for channels without a stream that plays
const { ACTIONS_ID_TOKEN_REQUEST_URL: tokenUrl, ACTIONS_ID_TOKEN_REQUEST_TOKEN: tokenKey } = process.env;
let asked = 0;
if (tokenUrl && tokenKey) {
  const perCountry: Record<string, number> = {};
  for (const c of chosen.values()) perCountry[c.country] = (perCountry[c.country] ?? 0) + 1;
  const wasLive = new Set(before.filter((c) => c.video).map((c) => c.id));
  const wanted = Object.entries(official.youtube)
    .flatMap(([ids, names]) => {
      // A website shared by several channels links to the YouTube channel of the network, so its main channel gets it.
      const free = ids.split(" ").filter((id) => listable(id) && !chosen.has(id)).map((id) => fromRow(rows.get(id)!));
      if (free.length === 0 || (free.length < ids.split(" ").length && ids.includes(" "))) return [];
      const c = free.sort((a, b) => weight(a) - weight(b) || a.name.length - b.name.length)[0];
      return names.filter((n) => /^(UC[\w-]{22}|@[\w.%-]{3,60}|user\/[\w.%-]{2,60})$/.test(n)).slice(0, 1).map((name) => ({ c, name }));
    })
    .sort((a, b) => Number(wasLive.has(b.c.id)) - Number(wasLive.has(a.c.id)) || weight(a.c) - weight(b.c));
  // One from each country in turn, those with the fewest channels first, so that small countries get their share.
  const queues = [...Map.groupBy(wanted, (w) => w.c.country)].sort(([a], [b]) => (perCountry[a] ?? 0) - (perCountry[b] ?? 0)).map(([, q]) => q);
  const order: typeof wanted = [];
  for (let i = 0; order.length < Math.min(ASK, wanted.length); i++) for (const q of queues) if (q[i] && order.length < ASK) order.push(q[i]);
  const byName = new Map(order.map((w) => [w.name, w.c]));
  const names = [...byName.keys()];
  const tubes = new Set<string>();
  const pass = async () => {
    const res = await fetch(`${tokenUrl}&audience=${encodeURIComponent(SITE_URL)}`, { headers: { Authorization: `Bearer ${tokenKey}` } });
    return `Bearer ${((await res.json()) as { value: string }).value}`;
  };
  let token = await pass();
  for (let i = 0; i < names.length; i += PER_CALL) {
    if (i % 300 === 0) token = await pass(); // it lasts five minutes
    const res = await fetch(`${SITE_URL}/api/on-air`, { method: "POST", headers: { Authorization: token, "Content-Type": "application/json" }, body: JSON.stringify(names.slice(i, i + PER_CALL)) }).catch(() => null);
    if (!res?.ok) {
      console.log("YouTube:", res?.status, await res?.text().catch(() => ""));
      if (res?.status === 403 || res?.status === 503) break;
      continue;
    }
    asked += Math.min(PER_CALL, names.length - i);
    for (const live of (await res.json()) as OnAir[]) {
      const c = byName.get(live.asked)!;
      const open = (!live.allowed || live.allowed.includes(c.country)) && !live.blocked?.includes(c.country);
      if (!open || tubes.has(live.channel)) continue;
      tubes.add(live.channel);
      const home = !!live.allowed || (live.blocked?.length ?? 0) > 20;
      chosen.set(c.id, { ...c, url: "", video: live.video, tube: live.channel, says: `${live.name}: ${live.title}`, ...(home && { home }), languages: languages.get(c.id) ?? [] });
    }
  }
  console.log(`YouTube: asked ${asked} of ${wanted.length}, ${tubes.size} are on the air around the clock`);
}

const channels = [...chosen.values()].sort((a, b) => a.country.localeCompare(b.country) || Number(!!a.home) - Number(!!b.home) || weight(a) - weight(b) || a.name.localeCompare(b.name));
const reasons = Object.entries(Object.groupBy(Object.values(failed), (w) => w)).map(([w, l]) => `${w}: ${l!.length}`);
console.log(`${channels.length} channels from ${new Set(channels.map((c) => c.country)).size} countries: ${streams} streams, ${channels.filter((c) => c.home).length} open at home only. Failed: ${reasons.join(", ")}`);
await writeFile(process.argv[2], JSON.stringify({ syncedAt: new Date().toISOString().slice(0, 10), channels, failed }, null, 1) + "\n");
process.exit(0);
