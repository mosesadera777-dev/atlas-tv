/**
 * Finds the newest films, episodes and trailers that many people watch, on the channels of their owners. Runs twice a day
 * on GitHub (workflow "In demand"): node scripts/demand.mts OUTPUT [quick]
 * The newest 15 videos of a channel come from YouTube's public feed, for nothing. Broadcasters that post more than that
 * in a day are asked for up to 150, and all owners for what they have on the air: about 600 of 10,000 free units.
 */
import { writeFile } from "node:fs/promises";
import { MAKERS } from "../src/content/film-makers.ts";
import { SERIES_MAKERS } from "../src/content/series-makers.ts";
import leftOut from "../src/content/left-out-films.json" with { type: "json" };
import { isFilm, isTrailer } from "../src/lib/cinema.ts";
import { mostWanted, newEpisode, type Demand, type Hot } from "../src/lib/demand.ts";
import { feedUrl } from "../src/lib/feed.ts";
import type { Listed } from "../src/lib/library-types.ts";
import { PER_CALL, type OnAir } from "../src/lib/on-air.ts";
import { ask } from "./ask-worker.mts";

const quick = process.argv[3] === "quick";
const now = Date.now();
const DAY = 86_400_000;
const PAGES = quick ? 0 : 3;

/** Their long videos of the week are cuttings, talk and music, not series. */
const CLIPS = ["kbs-classic", "kbs-world", "mango-tv", "nosey", "star-tv", "porta-dos-fundos"];
interface Owner { slug: string; channel: string; shows: "trailers" | "films" | "shorts" | "series"; loose?: true }
const owners: Owner[] = [...MAKERS.filter((m) => m.shows !== "shorts"), ...SERIES_MAKERS.filter((m) => !m.loose && !CLIPS.includes(m.slug)).map((m) => ({ slug: m.slug, channel: m.channel, shows: "series" as const }))];
const oldest = { trailers: 30, films: 75, shorts: 0, series: 8 };

const wanted = new Map<string, Owner>();
const silent: string[] = [];
const queue = [...owners];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let o = queue.shift(); o; o = queue.shift()) {
      const res = await fetch(feedUrl(o.channel, "videos"), { signal: AbortSignal.timeout(15_000) }).catch(() => null);
      const entries = (res?.ok ? await res.text() : "").split("<entry>").slice(1);
      const list = entries.map((e) => ({ id: /<yt:videoId>([\w-]{11})</.exec(e)?.[1] ?? "", at: Date.parse(/<published>([^<]+)/.exec(e)?.[1] ?? "") }));
      if (list.length === 0) silent.push(`${o.slug} ${res?.status ?? ""}`);
      for (const v of list) if (v.id && now - v.at < oldest[o.shows] * DAY) wanted.set(v.id, o);
      // Fifteen videos in less than two days: the episodes of the week are further down.
      if (o.shows !== "series" || (list.length === 15 && now - Math.min(...list.map((v) => v.at)) > 6 * DAY)) continue;
      for (let page = 0, next: string | undefined = ""; page < PAGES && next !== undefined; page++) {
        const answer: { ids: string[]; next?: string } = await ask<{ ids: string[]; next?: string }>("library/uploads", next ? [o.channel, next] : [o.channel]).catch(() => ({ ids: [] }));
        for (const id of answer.ids) wanted.set(id, o);
        next = answer.next;
      }
    }
  })
);
if (silent.length > owners.length / 3) throw new Error(`No feed from ${silent.length} of ${owners.length} owners`);

const ids = [...wanted.keys()];
const videos: Listed[] = [];
for (let i = 0; i < ids.length; i += 100) videos.push(...(await ask<Listed[]>("library/videos", ids.slice(i, i + 100))));
const films: Hot[] = [];
const trailers: Hot[] = [];
const shows = new Map<string, Hot & { n: number }>();
for (const v of videos) {
  const o = wanted.get(v.id)!;
  if (now - Date.parse(v.at) > oldest[o.shows] * DAY || (v.allowed && v.allowed.length < 20)) continue;
  const hot: Hot = { id: v.id, title: v.title.trim(), by: o.slug, seconds: v.seconds, at: v.at, views: v.views, ...(v.blocked?.length && { not: v.blocked }), ...(v.allowed && { only: v.allowed }) };
  if (o.shows === "trailers") {
    if (isTrailer(v.title) && v.seconds >= 30 && v.seconds <= 300) trailers.push(hot);
  } else if (o.shows === "films") {
    if (isFilm(v.title, v.seconds, "films") && !(leftOut as string[]).includes(v.id)) films.push(hot);
  } else {
    const e = newEpisode(v.title, v.seconds, o.slug);
    if (!e) continue;
    const key = `${o.slug} ${e.show.toLowerCase()}`;
    const old = shows.get(key);
    // The newest episode of each show, and of two versions the one that more people watch.
    if (!old || e.n > old.n || (e.n === old.n && v.views > old.views)) shows.set(key, { ...hot, title: `${e.show}, episode ${e.n}`, n: e.n });
  }
}
const live: Demand["live"] = [];
if (!quick) {
  const all = [...MAKERS.filter((m) => m.shows !== "trailers"), ...SERIES_MAKERS];
  for (let i = 0; i < all.length; i += PER_CALL) {
    const found = await ask<OnAir[]>("on-air", all.slice(i, i + PER_CALL).map((m) => m.channel)).catch(() => []);
    for (const l of found) {
      const by = all.find((m) => m.channel === l.channel || m.channel === l.asked);
      if (by) live.push({ id: l.video, title: l.title, by: by.slug, ...(l.blocked?.length && { not: l.blocked }), ...(l.allowed && { only: l.allowed }) });
    }
  }
}
const result: Demand = {
  syncedAt: new Date(now).toISOString(),
  episodes: mostWanted([...shows.values()], 8, 90, now),
  films: mostWanted(films, 6, 60, now),
  trailers: mostWanted(trailers, 3, 30, now),
  live,
};
for (const [name, list] of Object.entries(result).filter(([, l]) => Array.isArray(l)) as [string, Hot[]][]) {
  console.log(`== ${name}: ${list.length}, from ${new Set(list.map((v) => v.by)).size} owners`);
  for (const v of list.slice(0, 45)) console.log(`${v.at?.slice(0, 10)} ${v.views} ${v.by} | ${v.title} ${v.not ? `| not in ${v.not.length}` : ""}${v.only ? `| only in ${v.only.length}` : ""}`);
}
console.log(`${videos.length} videos looked at. No feed: ${silent.join(", ") || "none"}`);
if (result.episodes.length + result.films.length < 10) throw new Error("Too little was found. The old list stays.");
await writeFile(process.argv[2], JSON.stringify(result) + "\n");
