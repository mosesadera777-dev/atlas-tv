/**
 * Collects films and trailers from the channels in src/content/film-makers.ts. Runs on GitHub (workflow "Films"),
 * because our Worker holds the YouTube key: node scripts/films.mts OUTPUT films|trailers
 * "trailers" also says which film owners are on the air around the clock.
 * Costs 2 of YouTube's 10,000 free units a day for each 50 videos it looks at.
 */
import { writeFile } from "node:fs/promises";
import { MAKERS } from "../src/content/film-makers.ts";
import { isFilm, isTrailer, type Film } from "../src/lib/cinema.ts";
import type { Listed } from "../src/lib/library-types.ts";
import { PER_CALL, type OnAir } from "../src/lib/on-air.ts";
import { ask } from "./ask-worker.mts";

const what = process.argv[3] === "trailers" ? "trailers" : "films";
const films: Film[] = [];
/** More trailers from the streaming services, for their titles of the last year. */
const older: Film[] = [];
const failed: string[] = [];
let looked = 0;
const makers = MAKERS.filter((m) => (m.shows === "trailers") === (what === "trailers"));
const queue = [...makers];
/** Open to the whole world. In a cinema room everybody sees the same film, so nobody may be shut out of it. */
const everywhere = (v: Listed) => !v.allowed && !v.blocked?.length;
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let m = queue.shift(); m; m = queue.shift()) {
      try {
        const ids: string[] = [];
        let next: string | undefined = "";
        for (let page = 0; page < (m.pages ?? 1) && next !== undefined; page++) {
          const answer: { ids: string[]; next?: string } = await ask("library/uploads", next ? [m.channel, next] : [m.channel]);
          ids.push(...answer.ids);
          next = answer.next;
        }
        const list: Listed[] = [];
        for (let i = 0; i < ids.length; i += 100) list.push(...(await ask<Listed[]>("library/videos", ids.slice(i, i + 100))));
        looked += ids.length;
        const fits = list.filter((v) => everywhere(v) && (m.shows === "trailers" ? isTrailer(v.title) && v.seconds >= 30 && v.seconds <= 300 : isFilm(v.title, v.seconds, m.shows)));
        const most = m.shows === "trailers" ? 12 : 40;
        const found = fits.map((v): Film => ({ id: v.id, title: v.title.trim(), by: m.slug, seconds: v.seconds, at: v.at.slice(0, 10), ...(what === "films" && { views: v.views }) }));
        films.push(...found.slice(0, most));
        if (m.shows === "trailers") older.push(...found.slice(most));
        console.log(`${m.name}: ${fits.length} of ${ids.length}`);
      } catch (error) {
        failed.push(m.slug);
        console.log(`${m.name}: ${String(error)}`);
      }
    }
  })
);
/** Film owners that broadcast around the clock. */
const live: OnAir[] = [];
const owners = MAKERS.filter((m) => m.shows !== "trailers").map((m) => m.channel);
if (what === "trailers") for (let i = 0; i < owners.length; i += PER_CALL) live.push(...(await ask<OnAir[]>("on-air", owners.slice(i, i + PER_CALL)).catch((e) => (console.log(String(e)), []))));
for (const l of live) console.log(`ON THE AIR ${l.name}: ${l.title}`);
console.log(`${films.length} films, shorts and trailers out of ${looked} videos. ${older.length} older trailers. Failed: ${failed.join(", ") || "none"}`);
if (failed.length > makers.length / 3) throw new Error("Too many channels failed");
await writeFile(process.argv[2], JSON.stringify({ syncedAt: new Date().toISOString().slice(0, 10), failed, films, ...(what === "trailers" && { older, live: live.filter((l) => !l.allowed && !l.blocked?.length).map((l) => ({ id: l.video, title: l.title, by: MAKERS.find((m) => m.channel === l.channel || m.channel === l.asked)!.slug })) }) }, null, 1) + "\n");
