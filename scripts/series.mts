/**
 * Collects series with whole episodes from the playlists of src/content/series-makers.ts. Runs on GitHub (workflow
 * "Series"), because our Worker holds the YouTube key: node scripts/series.mts OUTPUT [slugs of a few owners]
 * Costs about 40 of YouTube's 10,000 free units a day for each owner.
 */
import { writeFile } from "node:fs/promises";
import { SERIES_MAKERS } from "../src/content/series-makers.ts";
import type { Listed } from "../src/lib/library-types.ts";
import { NO_SERIES, closedIn, episodeNumber, fullName, seriesName, slugOf, toEpisodes, type Series } from "../src/lib/series.ts";
import { ask } from "./ask-worker.mts";

interface Playlist { id: string; title: string; at: string; count: number }
const PER_OWNER = 10;
const TRIED = 16;
const only = (process.argv[3] ?? "").split(/[\s,]+/).filter(Boolean);
const makers = SERIES_MAKERS.filter((m) => only.length === 0 || only.includes(m.slug));
const found: Series[] = [];
const failed: string[] = [];
const queue = [...makers];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let m = queue.shift(); m; m = queue.shift()) {
      const mine: Series[] = [];
      const no: string[] = [];
      try {
        const lists: Playlist[] = [];
        for (let page = 0, next: string | undefined = ""; page < 2 && next !== undefined; page++) {
          const answer: { lists: Playlist[]; next?: string } = await ask("library/playlists", next ? [m.channel, next] : [m.channel]);
          lists.push(...answer.lists);
          next = answer.next;
        }
        const fit = lists.filter((l) => l.count >= 4 && l.count <= 250 && !NO_SERIES.test(l.title)).sort((a, b) => b.at.localeCompare(a.at));
        for (const l of fit.slice(0, TRIED)) {
          if (mine.length >= PER_OWNER) break;
          const ids: string[] = [];
          let next: string | undefined = "";
          const more = async () => {
            const answer: { ids: string[]; next?: string } = await ask("library/playlists", next ? [l.id, next] : [l.id]);
            ids.push(...answer.ids);
            next = answer.next;
          };
          const videos: Listed[] = [];
          await more();
          if (ids.length === 0) continue;
          videos.push(...(await ask<Listed[]>("library/videos", ids)));
          // The first fifty show whether it is worth going on.
          if (!toEpisodes(videos, !!m.loose)) {
            const closed = videos.filter((v) => v.allowed || v.blocked?.length).length;
            no.push(`${l.title} [${videos.length} videos, ${videos.filter((v) => v.seconds >= 900).length} long, ${videos.filter((v) => episodeNumber(v.title)).length} numbered, ${closed} closed, e.g. "${videos[0]?.title}" ${videos[0]?.blocked?.length ?? ""} ${videos[0]?.allowed?.length ?? ""}]`);
            continue;
          }
          while (next && ids.length < 250) {
            const before = ids.length;
            await more();
            if (ids.length === before) break;
            videos.push(...(await ask<Listed[]>("library/videos", ids.slice(before))));
          }
          const episodes = toEpisodes(videos, !!m.loose);
          if (!episodes) continue;
          const name = fullName(seriesName(l.title), m.name);
          const shown = new Set(episodes.map((e) => e.id));
          const at = videos.filter((v) => shown.has(v.id)).map((v) => v.at.slice(0, 10)).sort().at(-1)!;
          mine.push({ slug: [m.slug, slugOf(name) || l.id.slice(-8).toLowerCase().replace(/[^a-z0-9]/g, "x")].join("-"), name, by: m.slug, at, episodes, ...closedIn(videos, episodes) });
        }
        console.log(`${m.name}: ${mine.length} series out of ${fit.length} fitting and ${lists.length} lists: ${mine.map((s) => `${s.name} (${s.episodes.length}${s.not ? `, not in ${s.not.length}` : ""}${s.only ? `, only in ${s.only.length}` : ""})`).join("; ")} || NOT: ${no.slice(0, 6).join("; ")}`);
      } catch (error) {
        failed.push(m.slug);
        console.log(`${m.name}: ${String(error)}`);
      }
      found.push(...mine);
    }
  })
);
const slugs = new Set<string>();
const series = found.sort((a, b) => a.by.localeCompare(b.by) || b.at.localeCompare(a.at)).filter((s) => !slugs.has(s.slug) && slugs.add(s.slug));
console.log(`${series.length} series with ${series.reduce((n, s) => n + s.episodes.length, 0)} episodes. Failed: ${failed.join(", ") || "none"}`);
if (failed.length > makers.length / 3) throw new Error("Too many channels failed");
await writeFile(process.argv[2], JSON.stringify({ syncedAt: new Date().toISOString().slice(0, 10), failed, series }) + "\n");
