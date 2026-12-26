/**
 * Takes a snapshot of the newest official videos and the planned fixtures, so that
 * the pages have content before the Worker answers. Run: npm run data:videos
 */
import { writeFile } from "node:fs/promises";
import { LEAGUES } from "../src/content/leagues.ts";
import { feedUrl, fileUnder, merge, parseFeed, type Video } from "../src/lib/feed.ts";
import { parseFixtures, type Fixture } from "../src/lib/fixtures.ts";

const text = async (url: string) => {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (res?.ok) return res.text();
    if (res?.status === 404 || attempt === 3) throw new Error(`${url}: ${res?.status ?? "no answer"}`);
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
};
const now = new Date();
const today = now.toISOString().slice(0, 10);
const season = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
const videos: Record<string, Video[]> = {};
const fixtures: Record<string, Fixture[]> = {};
const queue = [...LEAGUES];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let league = queue.shift(); league; league = queue.shift()) {
      const { slug, channel } = league;
      // A channel that never went live has no list of broadcasts.
      const live = await text(feedUrl(channel, "live")).catch(() => "");
      videos[slug] = fileUnder(merge(parseFeed(live, slug, "live"), parseFeed(await text(feedUrl(channel, "videos")), slug, "videos")), league).slice(0, 24);
      if (!league.quiet && !videos[slug].some((v) => v.match)) console.log(`No matches at the moment: ${league.name}`);
      if (!league.fixtures) continue;
      const json = await text(`https://raw.githubusercontent.com/openfootball/football.json/master/${season}-${String(season + 1).slice(2)}/${league.fixtures.file}.json`);
      fixtures[slug] = parseFixtures(JSON.parse(json), league.fixtures.timeZone).filter((f) => f.day >= today);
    }
  })
);
const sorted = <T,>(o: Record<string, T>) => Object.fromEntries(LEAGUES.filter((l) => o[l.slug]).map((l) => [l.slug, o[l.slug]]));
await writeFile(new URL("../src/data/football.json", import.meta.url), JSON.stringify({ syncedAt: today, videos: sorted(videos), fixtures: sorted(fixtures) }, null, 1) + "\n");
const all = Object.values(videos).flat();
console.log(`${LEAGUES.length} channels, ${all.length} videos, ${all.filter((v) => v.match).length} whole matches, ${Object.values(fixtures).flat().length} planned fixtures`);
for (const l of LEAGUES) if (videos[l.slug].length === 0) console.warn(`No videos: ${l.name}`);
