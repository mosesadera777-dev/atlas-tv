/** Opens broadcasters' live pages once, like a visitor, and notes what their player asks for. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { closed } from "../src/lib/proof.ts";

await mkdir("result", { recursive: true });
const list = (await readFile("try/pages.txt", "utf8")).split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((l) => l.split(/\s+/));
const browser = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
const KEEP = /\.m3u8|\.mpd\b|\.flv|manifest|youtube(-nocookie)?\.com\/(embed|live|watch|channel|@)|dailymotion|facebook\.com\/.*(video|plugins)|twitch|livestream|jwplayer|jwplatform|player|brightcove|vimeo|castr|dacast|wowza|streamlock|\/live|stream/i;
const NOISE = /\.(css|png|jpe?g|svg|gif|webp|woff2?|ttf|ico)(\?|$)|google(tagmanager|-analytics|syndication|adservices)|doubleclick|gstatic|fonts\.|sentry|hotjar|clarity\.ms/i;
const ACCEPT = /^(accept( all)?( cookies)?|accetta( tutti| tutto)?|acceptar( totes)?|aceptar( todo)?|tout accepter|accepter( tout| et fermer)?|j.accepte|agree|i agree|ok|got it|allow all|alle akzeptieren|accepter alle|tillad alle|continue|close|x)$/i;
const PLAY = "video, .vjs-big-play-button, .jw-icon-display, .plyr__control--overlaid, .fp-play, .ytp-large-play-button, [class*='play-button'], [class*='btn-play'], [class*='playBtn'], [class*='play-icon'], [aria-label*='play' i], [title*='play' i], [id*='player']";
const all: object[] = [];
async function look([id, url]: string[], n: number) {
  const { origin, pathname } = new URL(url);
  const robots = await fetch(`${origin}/robots.txt`, { signal: AbortSignal.timeout(10_000) }).then(async (r) => (r.ok && /text\/plain/.test(r.headers.get("content-type") ?? "") ? r.text() : ""), () => "");
  if (closed(robots.slice(0, 200_000), pathname)) return void console.log(`\n### ${id} ${url}\n  robots.txt says no`);
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const asked = new Map<string, string>();
  context.on("request", (r) => { const u = r.url(); if (KEEP.test(u) && !NOISE.test(u) && !u.startsWith("data:") && asked.size < 60) asked.set(u.slice(0, 260), ""); });
  context.on("response", (r) => { const u = r.url().slice(0, 260); if (asked.has(u)) asked.set(u, `${r.status()}${/\.m3u8|\.mpd/.test(u) ? ` [cors ${r.headers()["access-control-allow-origin"] ?? "none"}]` : ""}`); });
  const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 35_000 }).catch((e: Error) => e.message.split("\n")[0].slice(0, 140));
  await pause(5_000);
  for (const b of await page.getByRole("button").all().catch(() => [])) { const t = ((await b.textContent().catch(() => "")) ?? "").trim(); if (ACCEPT.test(t)) { await b.click({ timeout: 1_500 }).catch(() => {}); break; } }
  await pause(1_500);
  for (const frame of page.frames().slice(0, 8)) { const b = frame.locator(PLAY).first(); if (await b.isVisible().catch(() => false)) await b.click({ timeout: 1_500, noWaitAfter: true }).catch(() => {}); }
  await pause(9_000);
  const videos = (await Promise.all(page.frames().slice(0, 10).map((f) => Promise.race([f.evaluate(() => [...document.querySelectorAll("video")].map((v) => `${v.currentSrc.slice(0, 160)} t=${v.currentTime.toFixed(1)} ${v.videoWidth}x${v.videoHeight}`)).catch(() => []), pause(3_000).then(() => [])])))).flat();
  const links = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => [(a.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40), (a as HTMLAnchorElement).href]).filter(([t, h]) => /live|direct|diret|directe|en vivo|ao vivo|watch|stream|toqqaannar|tv\b/i.test(`${t} ${h}`)).slice(0, 25).map((x) => x.join(" -> "))).catch(() => []);
  await page.screenshot({ path: `result/${String(n).padStart(2, "0")}-${id}.jpg`, type: "jpeg", quality: 50 }).catch(() => {});
  const title = await page.title().catch(() => "");
  console.log(`\n### ${id} ${url}\n  ${typeof res === "string" ? res : res?.status()} ${page.url() !== url ? `-> ${page.url()}` : ""} "${title.slice(0, 90)}"\n  VIDEO ${videos.join(" | ") || "none"}\n  FRAMES ${page.frames().slice(1, 9).map((f) => f.url().slice(0, 170)).filter((u) => u && u !== "about:blank" && !/google|doubleclick/.test(u)).join(" | ") || "none"}\n  ASKED\n${[...asked].map(([u, s]) => `    ${s} ${u}`).join("\n")}\n  LINKS\n${links.map((l) => `    ${l}`).join("\n")}`);
  all.push({ id, url, title, videos, asked: [...asked], links });
  await context.close();
}
let next = 0;
await Promise.all(Array.from({ length: 10 }, async () => { while (next < list.length) { const n = next++; await Promise.race([look(list[n], n).catch((e: Error) => console.log(`\n### ${list[n].join(" ")}\n  ${e.message.slice(0, 140)}`)), pause(90_000)]); } }));
await writeFile("result/pages.json", JSON.stringify(all, null, 1));
await browser.close();
process.exit(0);
