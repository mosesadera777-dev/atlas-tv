/**
 * Opens the broadcasters' own websites in a real Chrome and notes which stream their player asks for. Most players
 * are put on the page by scripts, so that find-official.mts, which only reads the text, does not see them.
 * Runs on GitHub in parts (workflow "Official in a browser"): node scripts/find-playing.mts PART PARTS OUTPUT
 */
import { readFile, writeFile } from "node:fs/promises";
import { chromium, type BrowserContext, type Page } from "playwright-core";
import { fromRow, isListable, isOthers, isOwnStream, ownDomain, type Channel } from "../src/lib/channel-rules.ts";
import { closed, isLasting, linksTo, nextPages, plain, streamsOn, tidy, vouchesFor, youtubeOn } from "../src/lib/proof.ts";
import { readDirectory } from "./directory.mts";

const [part, parts, output] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
/** Websites in this part, for a trial. */
const LIMIT = Number(process.env.LIMIT || Infinity);
const AT_ONCE = 9;
/** Minutes. What is left then waits for another run, and the least promising come last. */
const UNTIL = Date.now() + Number(process.env.MINUTES || 50) * 60_000;
const PER_SITE = 80_000;
const { rows, blocked, known, entries } = await readDirectory();
const { channels } = JSON.parse(await readFile(new URL("../src/data/channels.json", import.meta.url), "utf8")) as { channels: Channel[] };
const playing = new Set(channels.filter((c) => !c.doubt).map((c) => c.id));

interface Site {
  website: string;
  missing: { id: string; name: string }[];
  all: number;
  streams: { id: string; url: string }[];
}
const others = Map.groupBy(entries.filter((e) => !isOwnStream(e.url, e.site)), (e) => e.id);
const sites = new Map<string, Site>();
for (const row of rows.values()) {
  const c = fromRow(row);
  if (!isListable(row, blocked) || !known.has(c.country) || !ownDomain(c.site) || isOthers(c.site)) continue;
  const key = c.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  const site = sites.get(key) ?? { website: c.site, missing: [], all: 0, streams: [] };
  site.all++;
  if (!playing.has(c.id)) site.missing.push({ id: c.id, name: c.name });
  for (const e of others.get(c.id) ?? []) site.streams.push({ id: c.id, url: e.url });
  sites.set(key, site);
}
/** Pages where a station says it is live, for those whose website the list lacks or that do not link there. */
const live = JSON.parse(await readFile(new URL("../data/live-pages.json", import.meta.url), "utf8")) as Record<string, string[]>;
const pages: Site[] = Object.entries(live).flatMap(([id, urls]) => {
  const row = rows.get(id);
  return row ? urls.map((website) => ({ website, missing: [{ id, name: row.name }], all: 1, streams: (others.get(id) ?? []).map((e) => ({ id, url: e.url })) })) : [];
});
const have = Map.groupBy(channels, (c) => c.country);
const few = (s: Site) => have.get(fromRow(rows.get(s.missing[0].id)!).country)?.length ?? 0;
/** "pages" for live-pages.json alone. Countries after it narrow it down: "pages ls mu", or "all ke" with every website. */
const [only, ...countries] = (process.env.ONLY ?? "").split(" ");
const list = [...pages, ...(only === "pages" ? [] : sites.values())]
  .filter((s) => s.missing.length > 0 && (countries.length === 0 || countries.includes(s.missing[0].id.split(".").at(-1)!)))
  .sort((a, b) => Number(pages.includes(b)) - Number(pages.includes(a)) || Number(b.streams.length > 0) - Number(a.streams.length > 0) || few(a) - few(b))
  .filter((_, i) => i % parts === part)
  .slice(0, LIMIT);

const why: Record<string, number> = {};
const note = (reason: string) => void (why[reason] = (why[reason] ?? 0) + 1);
const robots = new Map<string, Promise<string>>();
async function allowed(url: string): Promise<boolean> {
  const { origin, pathname } = new URL(url);
  if (!robots.has(origin))
    robots.set(origin, fetch(`${origin}/robots.txt`, { signal: AbortSignal.timeout(10_000) }).then(async (r) => (r.ok && /text\/plain/.test(r.headers.get("content-type") ?? "") ? (await r.text()).slice(0, 200_000) : ""), () => ""));
  return !closed(await robots.get(origin)!, pathname);
}

const proven: Record<string, string[]> = {};
const seen: Record<string, string[]> = {};
const youtube: Record<string, string[]> = {};
/** On which page a stream was seen, for the person who looks through new channels. */
const where: Record<string, string> = {};
/** Channels whose website shows them in the player of Twitch. */
const onTwitch: Record<string, string> = {};
const put = (into: Record<string, string[]>, id: string, urls: string[]) => void (into[id] = [...new Set([...(into[id] ?? []), ...urls])].slice(0, 6));

const browser = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
const PLAY = "video, .vjs-big-play-button, .jw-icon-display, .plyr__control--overlaid, .fp-play, [class*='play-button'], [class*='btn-play'], [class*='playBtn'], [aria-label*='play' i], [id*='player']";
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Opens a page and says which streams its players asked for, and what it says. */
async function look(page: Page, asked: Set<string>, url: string): Promise<{ html: string; text: string } | null> {
  if (!(await allowed(url))) return (note("robots.txt"), null);
  asked.clear();
  const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20_000 }).catch((e: Error) => (note(/ERR_\w+|Timeout/.exec(e.message)?.[0] ?? "no page"), null));
  if (!res) return null;
  if (!res.ok()) return (note(String(res.status())), null);
  for (let i = 0; i < 9 && asked.size === 0; i++) await pause(500);
  if (asked.size === 0) {
    for (const frame of page.frames().slice(0, 6)) {
      const button = frame.locator(PLAY).first();
      if (await button.isVisible().catch(() => false)) await button.click({ timeout: 1_000, noWaitAfter: true }).catch(() => {});
    }
    for (let i = 0; i < 6 && asked.size === 0; i++) await pause(500);
  } else await pause(700);
  const html = await page.content().catch(() => "");
  const inside = await Promise.all(page.frames().slice(1, 8).map((f) => Promise.race([f.content().catch(() => ""), pause(2_000).then(() => "")])));
  const text = plain([html, ...inside].join("\n").slice(0, 3_000_000));
  // What the player asked for comes first, then what is only written there.
  const written = streamsOn(text);
  for (const u of written) if (isLasting(u)) asked.add(tidy(u));
  return { html, text: `${text}\n${[...asked].join("\n")}` };
}

let answered = 0;
async function visit(site: Site, context: BrowserContext) {
  const asked = new Set<string>();
  const alone = site.all === 1;
  context.on("request", (r) => {
    const twitch = /usher\.ttvnw\.net\/.*\/([\w]{3,30})\.m3u8/.exec(r.url())?.[1];
    if (twitch && alone) onTwitch[site.missing[0].id] ??= twitch;
    if (/^https:\/\/[^?#]+\.m3u8([?#]|$)/i.test(r.url()) && isLasting(r.url()) && asked.size < 12) asked.add(tidy(r.url()));
  });
  await context.route(/\.(png|jpe?g|gif|webp|avif|svg|woff2?|ttf|ts|m4s|aac|mp4|mp3|webm)([?#]|$)/i, (route) => route.abort());
  const page = await context.newPage();
  context.on("page", (p) => void p.close().catch(() => {}));
  const tube: string[] = [];
  const take = (text: string, ids: string[]) => {
    for (const s of site.streams) if (vouchesFor(text, s.url)) put(proven, s.id, [s.url]);
    for (const id of ids) if (asked.size > 0) {
      put(seen, id, [...asked].slice(0, 4));
      where[id] ??= page.url();
    }
    tube.push(...youtubeOn(text));
  };
  const first = await look(page, asked, site.website);
  if (!first) return;
  answered++;
  const from = page.url();
  take(first.text, alone ? [site.missing[0].id] : []);
  const only = alone ? site.missing[0].id : "";
  if (!only || !(proven[only] || seen[only])) {
    const named = alone ? [] : linksTo(first.html, from, site.missing).slice(0, 6);
    const pages = [...named, ...nextPages(first.html, from).links.filter((l) => !named.some((n) => n.url === l)).slice(0, alone ? 3 : 2).map((url) => ({ url, id: only }))];
    for (const { url, id } of pages) {
      const next = await look(page, asked, url);
      if (!next) continue;
      take(next.text, id ? [id] : []);
      if (only && (proven[only] || seen[only])) break;
    }
  }
  const ranked = [...Map.groupBy(tube, (t) => t)].sort((a, b) => b[1].length - a[1].length).map(([t]) => t);
  if (ranked.length > 0) youtube[site.missing.map((m) => m.id).join(" ")] = ranked.slice(0, 3);
}

process.on("uncaughtException", (e) => console.log("passed over:", e.message)); // one broken website must not end the run
process.on("unhandledRejection", (e) => console.log("passed over:", String(e).slice(0, 100)));
let next = 0;
const save = () => writeFile(output, JSON.stringify({ sites: next, answered, proven, seen, youtube, where, twitch: onTwitch }));
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    while (next < list.length && Date.now() < UNTIL) {
      const site = list[next++];
      if (next % 100 === 0) {
        console.log(`${next} of ${list.length}, ${answered} answered, ${Object.keys(proven).length} proven, ${Object.keys(seen).length} seen`);
        void save();
      }
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, acceptDownloads: false }).catch(() => null);
      if (!context) break;
      await Promise.race([visit(site, context).catch((e: Error) => note(e.message.slice(0, 40))), pause(PER_SITE).then(() => note("too slow"))]);
      await Promise.race([context.close().catch(() => {}), pause(5_000)]);
    }
  })
);
await save();
console.log(`${answered} of ${next} websites answered, ${list.length - next} not visited. Proven: ${Object.keys(proven).length}, seen: ${Object.keys(seen).length}, YouTube: ${Object.keys(youtube).length}`);
console.log(why);
process.exit(0);
