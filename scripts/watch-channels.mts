/**
 * Watches every TV channel in a real Chrome, with the same player as the site, until the picture moves. A list of
 * pictures that can be read is no proof: their pieces can be closed to other sites, or in a format no browser knows.
 * Runs on GitHub (workflow "Watch channels"), in parts: node scripts/watch-channels.mts PART OF OUTPUT
 */
import { readFile, writeFile } from "node:fs/promises";
import { chromium, type Page } from "playwright-core";
import { SITE_ORIGIN } from "../src/config/site.ts";
import type { Channel } from "../src/lib/channel-rules.ts";

const [part, of, output] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
const AT_ONCE = 8;
/** Seconds. The site gives up after about the same time. */
const PATIENCE = 22;

export interface Watched {
  /** The picture moved. */
  ok: boolean;
  /** Seconds until then. */
  after?: number;
  /** Lines of the picture. 0 is sound only. */
  lines?: number;
  why?: string;
}
const { channels } = JSON.parse(await readFile(new URL("../src/data/channels.json", import.meta.url), "utf8")) as { channels: Channel[] };
const mine = channels.filter((c) => c.url).filter((_, i) => i % of === part);
const hls = await readFile(new URL("../node_modules/hls.js/dist/hls.min.js", import.meta.url), "utf8");

const browser = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
async function open(): Promise<Page> {
  const page = await browser.newPage();
  // The page has the address of the site, because broadcasters look at that.
  await page.route(`${SITE_ORIGIN}/watch-test`, (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><video muted playsinline></video>" }));
  await page.goto(`${SITE_ORIGIN}/watch-test`);
  await page.addScriptTag({ content: hls });
  return page;
}
const watch = (page: Page, url: string): Promise<Watched> =>
  page.evaluate(
    ({ url, patience }) =>
      new Promise<Watched>((done) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const Hls = (window as any).Hls;
        const old = document.querySelector("video")!;
        const video = old.cloneNode() as HTMLVideoElement;
        old.replaceWith(video);
        video.muted = true;
        const from = performance.now();
        const player = new Hls({ manifestLoadingTimeOut: 12_000, manifestLoadingMaxRetry: 1 });
        let why = "";
        let repaired = false;
        let first = -1;
        const end = (result: Watched) => {
          clearInterval(look);
          player.destroy();
          video.removeAttribute("src");
          video.load();
          done(result);
        };
        const look = setInterval(() => {
          if (video.readyState >= 2 && first < 0) first = video.currentTime;
          const after = Math.round((performance.now() - from) / 100) / 10;
          if (first >= 0 && video.currentTime - first > 0.8) end({ ok: true, after, lines: video.videoHeight });
          else if (after > patience) end({ ok: false, why: why || (first < 0 ? "nothing came" : "stands still") });
        }, 250);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        player.on(Hls.Events.ERROR, (_: unknown, e: any) => {
          const code = e.response?.code;
          if (e.fatal || !why) why = `${e.details}${code ? ` ${code}` : ""}`;
          if (!e.fatal) return;
          if (e.type === Hls.ErrorTypes.MEDIA_ERROR && !repaired) {
            repaired = true;
            player.recoverMediaError();
          } else end({ ok: false, why });
        });
        player.on(Hls.Events.MANIFEST_PARSED, () => void video.play().catch(() => {}));
        player.loadSource(url);
        player.attachMedia(video);
      }),
    { url, patience: PATIENCE }
  );

const result: Record<string, Watched> = {};
async function round(list: Channel[], together: number) {
  let next = 0;
  await Promise.all(
    Array.from({ length: together }, async () => {
      let page = await open();
      while (next < list.length) {
        const c = list[next++];
        const limit = new Promise<Watched>((done) => setTimeout(() => done({ ok: false, why: "hangs" }), (PATIENCE + 15) * 1000));
        result[c.id] = await Promise.race([watch(page, c.url).catch((e: Error) => ({ ok: false, why: `crash ${e.message.slice(0, 60)}` })), limit]);
        if (result[c.id].why === "hangs" || result[c.id].why?.startsWith("crash")) {
          void page.close().catch(() => {});
          page = await open();
        }
        if (next % 50 === 0) console.log(`${next} of ${list.length}, ${Object.values(result).filter((r) => r.ok).length} play`);
      }
      await page.close().catch(() => {});
    })
  );
}
await round(mine, AT_ONCE);
// Once more for those that did not, with less going on at the same time.
await round(mine.filter((c) => !result[c.id].ok), 5);
const bad = mine.filter((c) => !result[c.id].ok);
console.log(`${mine.length - bad.length} of ${mine.length} play`);
for (const c of bad) console.log(`${c.country} | ${c.name} | ${c.home ? "home only" : ""} | ${result[c.id].why} | ${new URL(c.url).hostname}`);
await writeFile(output, JSON.stringify(result));
await browser.close();
process.exit(0);
