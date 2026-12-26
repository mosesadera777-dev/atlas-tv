/**
 * Asks the broadcasters' own websites which stream and which YouTube channel are theirs.
 * Runs on GitHub in parts (workflow "Official"): node scripts/find-official.mts PART PARTS OUTPUT
 */
import { readFile, writeFile } from "node:fs/promises";
import { fromRow, isFilm, isListable, isOwnStream, ownDomain } from "../src/lib/channel-rules.ts";
import { closed, nextPages, plain, streamsOn, vouchesFor, youtubeOn } from "../src/lib/proof.ts";
import { readDirectory } from "./directory.mts";

const [part, parts, output] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
const AT_ONCE = 30;
const PATIENCE = 15_000;
/** With FILMS=1 only the film channels, which are otherwise left out. */
const films = process.env.FILMS === "1";
const { rows, blocked, known, entries } = await readDirectory(films);

interface Site {
  website: string;
  ids: string[];
  streams: { id: string; url: string }[];
}
const sites = new Map<string, Site>();
for (const row of rows.values()) {
  const c = fromRow(row);
  if ((films ? !isFilm(row) || !isListable(row, blocked, true) : !isListable(row, blocked)) || !known.has(c.country) || !ownDomain(c.site)) continue;
  const key = c.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  const site = sites.get(key) ?? { website: c.site, ids: [], streams: [] };
  site.ids.push(c.id);
  for (const e of entries) if (e.id === c.id && !isOwnStream(e.url, e.site)) site.streams.push({ id: c.id, url: e.url });
  sites.set(key, site);
}
/** Websites that said something the last time are asked again only with ALL=1. */
const last = JSON.parse(await readFile(new URL("../data/official.json", import.meta.url), "utf8")) as Record<"proven" | "seen" | "youtube", Record<string, string[]>>;
const spoke = new Set([...Object.keys(last.proven), ...Object.keys(last.seen), ...Object.keys(last.youtube).flatMap((k) => k.split(" "))]);
const list = [...sites.values()].filter((s) => films || process.env.ALL === "1" || !s.ids.some((id) => spoke.has(id))).filter((_, i) => i % parts === part);
const why: Record<string, number> = {};
const note = (reason: string) => void (why[reason] = (why[reason] ?? 0) + 1);

const robots = new Map<string, Promise<string>>();
async function text(url: string): Promise<string | null> {
  const ask = async (u: string) => {
    const res = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (compatible; tv-stream-check/1.0)", Accept: "text/html,*/*" }, signal: AbortSignal.timeout(PATIENCE) });
    if (!res.ok) {
      if (!u.endsWith("/robots.txt")) note(String(res.status));
      return null;
    }
    const type = res.headers.get("content-type") ?? "";
    if (!/text|html|xml|json/.test(type)) return null;
    return (await res.text()).slice(0, 1_000_000);
  };
  try {
    const { origin, pathname } = new URL(url);
    if (!robots.has(origin)) robots.set(origin, ask(`${origin}/robots.txt`).then((r) => r ?? "", () => ""));
    if (closed(await robots.get(origin)!, pathname)) return (note("robots.txt"), null);
    return await ask(url);
  } catch (e) {
    note((e as { cause?: { code?: string } }).cause?.code ?? (e as Error).name);
    return null;
  }
}

/** Channel ID to the stream that its website plays. */
const proven: Record<string, string[]> = {};
/** Streams that a website of a single channel plays and that the directory does not know. */
const seen: Record<string, string[]> = {};
const youtube: Record<string, string[]> = {};
let answered = 0;

async function visit(site: Site) {
  const queue = [{ url: site.website, depth: 0 }];
  const done = new Set<string>();
  let left = 7; // pages per site
  let tube: string[] = [];
  const own = new Set<string>();
  while (queue.length > 0 && left-- > 0) {
    const { url, depth } = queue.shift()!;
    if (done.has(url)) continue;
    done.add(url);
    const html = await text(url);
    if (!html) continue;
    if (depth === 0) answered++;
    const page = plain(html);
    for (const s of site.streams) if (vouchesFor(page, s.url)) proven[s.id] = [...new Set([...(proven[s.id] ?? []), s.url])];
    streamsOn(page).forEach((u) => own.add(u));
    tube = [...new Set([...tube, ...youtubeOn(page)])];
    const { links, frames } = nextPages(html, url);
    if (depth < 3) queue.unshift(...frames.slice(0, 3).map((u) => ({ url: u, depth: depth + 1 })));
    if (depth === 0) queue.push(...links.slice(0, 3).map((u) => ({ url: u, depth: 1 })));
  }
  if (site.ids.length === 1 && own.size > 0 && own.size <= 4) seen[site.ids[0]] = [...own];
  if (tube.length > 0) youtube[site.ids.join(" ")] = tube.slice(0, 3);
}
process.on("uncaughtException", (e) => console.log("passed over:", e.message)); // one broken website must not end the run
let next = 0;
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    while (next < list.length) await Promise.race([visit(list[next++]).catch((e) => console.log(String(e))), new Promise((r) => setTimeout(r, 90_000))]);
  })
);
await writeFile(output, JSON.stringify({ sites: list.length, answered, proven, seen, youtube }));
console.log(`${answered} of ${list.length} sites answered. Streams proven: ${Object.keys(proven).length}, new: ${Object.keys(seen).length}, YouTube: ${Object.keys(youtube).length}`);
console.log(why);
process.exit(0);
