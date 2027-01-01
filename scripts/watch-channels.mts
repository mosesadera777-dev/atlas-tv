/**
 * Watches every TV channel in a real Chrome, with the same player as the site, until the picture moves. A list of
 * pictures that can be read is no proof: their pieces can be closed to other sites, or in a format no browser knows.
 * Runs on GitHub every day (workflow "Watch channels"), in parts: node scripts/watch-channels.mts PART OF OUTPUT [NEW]
 * NEW is the list that the workflow "Channels" made, so that new channels are watched before they go on the site.
 * ONLY narrows it down: "new" for those that are not on the site yet, or countries and channels, such as "TG MV ABSTV.ag".
 */
import { readFile, writeFile } from "node:fs/promises";
import { chromium, type Page } from "playwright-core";
import { SITE_ORIGIN } from "../src/config/site.ts";
import type { Channel } from "../src/lib/channel-rules.ts";
import { TWITCH_SCRIPT } from "../src/lib/twitch.ts";
import type { Watched } from "../src/lib/watched.ts";

const [part, of, output] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
const AT_ONCE = 8;
/** Seconds. The site gives up after about the same time. */
const PATIENCE = 22;

const { channels } = JSON.parse(await readFile(new URL("../src/data/channels.json", import.meta.url), "utf8")) as { channels: Channel[] };
const coming = process.argv[5] ? (JSON.parse(await readFile(process.argv[5], "utf8")) as { channels: Channel[] }).channels : [];
/** By address too: a channel can have another stream on the new list. The new one counts. */
const both = new Map([...channels, ...coming].map((c) => [c.id, c]));
const onSite = new Set(channels.map((c) => c.id));
const only = (process.env.ONLY ?? "").split(/[ ,]+/).filter(Boolean);
const wanted = (c: Channel) => only.length === 0 || (only[0] === "new" ? !onSite.has(c.id) : only.includes(c.country) || only.includes(c.id));
const mine = [...both.values()].filter((c) => (c.url || c.twitch) && wanted(c)).filter((_, i) => i % of === part);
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
/** Small pictures of the channels that are not on the site yet, to see by eye that the right one plays. */
const frames: Record<string, string> = {};
const watch = (page: Page, { url, native }: Channel): Promise<Watched & { frame?: string }> =>
  page.evaluate(
    ({ url, native, patience }) =>
      new Promise<Watched & { frame?: string }>((done) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const Hls = (window as any).Hls;
        const old = document.querySelector("video")!;
        const video = old.cloneNode() as HTMLVideoElement;
        old.replaceWith(video);
        video.muted = true;
        const from = performance.now();
        const frame = (from: HTMLVideoElement) => {
          try {
            const canvas = Object.assign(document.createElement("canvas"), { width: 200, height: 112 });
            canvas.getContext("2d")!.drawImage(from, 0, 0, 200, 112);
            return canvas.toDataURL("image/jpeg", 0.6);
          } catch {
            return ""; // the browser's own player does not give its pictures away
          }
        };
        /** Nothing but black: a radio station, or a station that is off the air. */
        const isBlack = () => {
          try {
            const canvas = Object.assign(document.createElement("canvas"), { width: 50, height: 28 });
            const brush = canvas.getContext("2d")!;
            brush.drawImage(video, 0, 0, 50, 28);
            return brush.getImageData(0, 0, 50, 28).data.every((v, i) => i % 4 === 3 || v < 24);
          } catch {
            return false;
          }
        };
        let player = native ? null : new Hls({ manifestLoadingTimeOut: 12_000, manifestLoadingMaxRetry: 1 });
        let alone = false;
        /** The browser's own player, as in src/components/TvSet.tsx. */
        const own = () => {
          player?.destroy();
          player = null;
          alone = true;
          video.addEventListener("error", () => end({ ok: false, why: why || `own player: ${video.error?.message.slice(0, 80)}` }));
          video.src = url;
          void video.play().catch(() => {});
        };
        let why = "";
        let repaired = false;
        let first = -1;
        let over = false;
        const end = (result: Watched & { frame?: string }) => {
          if (over) return;
          over = true;
          clearInterval(look);
          player?.destroy();
          video.removeAttribute("src");
          video.load();
          done(result);
        };
        const look = setInterval(() => {
          if (video.readyState >= 2 && first < 0) first = video.currentTime;
          const after = Math.round((performance.now() - from) / 100) / 10;
          const moves = first >= 0 && video.currentTime - first > 0.8;
          // A picture may begin in the dark, so black gets some seconds more.
          if (moves && video.videoHeight > 0 && isBlack()) {
            if (video.currentTime - first > 8 || after > patience) end({ ok: false, why: "black picture" });
          } else if (moves) end({ ok: true, after, frame: frame(video), lines: video.videoHeight, ...(alone && { native: true }) });
          else if (after > patience) end({ ok: false, why: why || (first < 0 ? "nothing came" : "stands still") });
        }, 250);
        if (!player) return own();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        player.on(Hls.Events.ERROR, (_: unknown, e: any) => {
          const code = e.response?.code;
          if (e.fatal || !why) why = `${e.details}${code ? ` ${code}` : ""}`;
          if (!e.fatal) return;
          if (e.type === Hls.ErrorTypes.MEDIA_ERROR && !repaired) {
            repaired = true;
            player.recoverMediaError();
          } else if (e.type === Hls.ErrorTypes.NETWORK_ERROR && !code) own();
          else end({ ok: false, why });
        });
        player.on(Hls.Events.MANIFEST_PARSED, () => void video.play().catch(() => {}));
        player.loadSource(url);
        player.attachMedia(video);
      }),
    { url, native, patience: PATIENCE }
  );

/** Twitch says itself whether a channel is on the air. */
const watchTwitch = (page: Page, channel: string): Promise<Watched> =>
  page.evaluate(
    async ({ channel, script, patience }) => {
      const from = performance.now();
      await new Promise((done, fail) => {
        if (window.Twitch) return done(0);
        const tag = document.createElement("script");
        tag.src = script;
        tag.onload = done;
        tag.onerror = () => fail(new Error("Twitch did not load"));
        document.head.append(tag);
      });
      document.querySelectorAll(".twitch").forEach((e) => e.remove());
      const box = document.createElement("div");
      box.className = "twitch";
      document.body.append(box);
      return new Promise<Watched>((done) => {
        const { Player } = window.Twitch!;
        const player = new Player(box, { channel, parent: [location.hostname], width: "640", height: "360", autoplay: true });
        const end = (result: Watched) => {
          box.remove();
          done(result);
        };
        player.addEventListener(Player.PLAYING, () => end({ ok: true, after: Math.round((performance.now() - from) / 100) / 10, lines: 1 }));
        player.addEventListener(Player.OFFLINE, () => end({ ok: false, why: "offline" }));
        setTimeout(() => end({ ok: false, why: "nothing came" }), patience * 1000);
      });
    },
    { channel, script: TWITCH_SCRIPT, patience: PATIENCE }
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
        const { frame, ...seen }: Watched & { frame?: string } = await Promise.race([(c.twitch ? watchTwitch(page, c.twitch) : watch(page, c)).catch((e: Error) => ({ ok: false, why: `crash ${e.message.slice(0, 60)}` })), limit]);
        result[c.id] = seen;
        if (frame && !onSite.has(c.id)) frames[c.id] = frame;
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
for (const c of bad) console.log(`${c.country} | ${c.name} | ${c.home ? "home only" : ""} | ${result[c.id].why} | ${c.twitch ? "Twitch" : new URL(c.url).hostname}`);
await writeFile(output, JSON.stringify(result));
await writeFile(`frames-${part}.json`, JSON.stringify(frames));
await browser.close();
process.exit(0);
