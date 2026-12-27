/**
 * Collects whole series from broadcasters' own accounts on Dailymotion, whose API is open to everybody and needs no key:
 * node scripts/dailymotion.mts OUTPUT
 */
import { writeFile } from "node:fs/promises";
import { ON_DAILYMOTION, getSeriesMaker } from "../src/content/series-makers.ts";
import { borders } from "../src/lib/dailymotion.ts";
import { newEpisode } from "../src/lib/demand.ts";
import { NO_SERIES, slugOf, type Episode, type Series } from "../src/lib/series.ts";

interface Video { id: string; title: string; duration: number; created_time: number; allow_embed: boolean; geoblocking: string[] }
const PER_OWNER = 25;
const LEAST = 5;
async function videos(user: string, options: Record<string, string>, pages: number): Promise<Video[]> {
  const all: Video[] = [];
  for (let page = 1; page <= pages; page++) {
    const query = new URLSearchParams({ fields: "id,title,duration,created_time,allow_embed,geoblocking", longer_than: "14", limit: "100", page: String(page), ...options });
    const res = await fetch(`https://api.dailymotion.com/user/${user}/videos?${query}`, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`${user}: ${res.status}`);
    const { list, has_more } = (await res.json()) as { list: Video[]; has_more: boolean };
    all.push(...list);
    if (!has_more) break;
  }
  return all;
}
type Found = Video & { show: string; n: number };
const episodesOf = (list: Video[], by: string) =>
  list.flatMap((v): Found[] => {
    const e = v.allow_embed && !NO_SERIES.test(v.title.split("|")[0]) ? newEpisode(v.title, v.duration, by) : null;
    return e ? [{ ...v, ...e }] : [];
  });
const key = (show: string) => slugOf(show.replace(/\b(drama|serial)\b/gi, ""));

const series: Series[] = [];
const failed: string[] = [];
const queue = [...ON_DAILYMOTION];
await Promise.all(
  Array.from({ length: 5 }, async () => {
    for (let o = queue.shift(); o; o = queue.shift()) {
      const mine: Series[] = [];
      const no: string[] = [];
      try {
        const newest = episodesOf(await videos(o.user, { sort: "recent" }, 10), o.slug);
        const shows = [...Map.groupBy(newest, (v) => key(v.show))].filter(([k, l]) => k && l.length >= 3);
        for (const [k, some] of shows) {
          if (mine.length >= PER_OWNER) break;
          const name = some[0].show;
          // The first list ends somewhere in the middle of a series, so ask for this one by name.
          const more = episodesOf(await videos(o.user, { search: name }, 3), o.slug).filter((v) => key(v.show) === k);
          const byNumber = new Map<number, Found>();
          for (const v of [...some, ...more]) if (!byNumber.has(v.n)) byNumber.set(v.n, v);
          const list = [...byNumber.values()].sort((a, b) => a.n - b.n);
          // From the beginning and with few holes, or it is no use to a viewer.
          if (list.length < LEAST || list[0].n > 2 || list.length < list.at(-1)!.n * 0.75) {
            no.push(`${name} (${list.length}, ${list[0].n} to ${list.at(-1)!.n})`);
            continue;
          }
          const edges = list.map((v) => borders(v.geoblocking));
          const not = [...new Set(edges.flatMap((e) => e.not ?? []))].sort();
          const only = edges.find((e) => e.only)?.only;
          if (only && only.length < 100) {
            no.push(`${name} (only in ${only.length} countries)`);
            continue;
          }
          const episodes = list.map((v): Episode => ({ id: v.id, title: v.title.trim(), n: v.n, seconds: v.duration }));
          const at = new Date(Math.max(...list.map((v) => v.created_time)) * 1000).toISOString().slice(0, 10);
          mine.push({ slug: `${o.slug}-${k}`, name, by: o.slug, at, episodes, ...(not.length > 0 && { not }), ...(only && { only }) });
        }
      } catch (error) {
        failed.push(o.slug);
        console.log(String(error));
      }
      console.log(`${getSeriesMaker(o.slug)?.name}: ${mine.length}: ${mine.map((s) => `${s.name} (${s.episodes.length}, ${s.at.slice(0, 4)}${s.not ? `, not in ${s.not.join(" ")}` : ""})`).join("; ")} || NOT: ${no.slice(0, 12).join("; ")}`);
      series.push(...mine);
    }
  })
);
if (failed.length > 3) throw new Error("Too many accounts failed. The old list stays.");
series.sort((a, b) => a.by.localeCompare(b.by) || b.at.localeCompare(a.at));
console.log(`${series.length} series with ${series.reduce((n, s) => n + s.episodes.length, 0)} episodes. Failed: ${failed.join(", ") || "none"}`);
await writeFile(process.argv[2], JSON.stringify({ syncedAt: new Date().toISOString().slice(0, 10), failed, series }) + "\n");
