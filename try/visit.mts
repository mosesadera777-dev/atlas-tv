/**
 * Visits country pages of the live site like a person: starts every channel and notes whether the picture moves.
 * COUNTRIES="togo chad" PER=12 node try/visit.mts
 */
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, type Page } from "playwright-core";

const SITE = process.env.SITE || "https://atlas-radio.com/tv";
const countries = (process.env.COUNTRIES || "togo").split(/\s+/).filter(Boolean);
const PER = Number(process.env.PER || 12);
const PATIENCE = 28;
await mkdir("result", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
interface Seen { country: string; name: string; about: string; ok: boolean; after: number; how: string; says: string }
const all: Seen[] = [];
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function state(page: Page) {
  const own = await page
    .evaluate(() => {
      const v = document.querySelector<HTMLVideoElement>(".tv video");
      return { trouble: !!document.querySelector("[data-trouble]"), time: v ? v.currentTime : -1, ready: v ? v.readyState : -1, lines: v ? v.videoHeight : -1, note: [...document.querySelectorAll(".tv p[role=status]")].map((p) => p.textContent).join(" ") };
    })
    .catch(() => null);
  const frame = page.frames().find((f) => /youtube\.com\/embed|player\.twitch\.tv/.test(f.url()));
  const inside = frame
    ? await frame
        .evaluate(() => {
          const v = document.querySelector("video");
          return { time: v ? v.currentTime : -1, ready: v ? v.readyState : -1, lines: v ? v.videoHeight : -1, says: (document.querySelector(".ytp-error, .ytp-error-content-wrap, .ytp-offline-slate")?.textContent ?? "").trim().slice(0, 200), title: (document.querySelector(".ytp-title-link")?.textContent ?? "").slice(0, 120) };
        })
        .catch(() => null)
    : null;
  return { own, inside };
}

async function visit(slug: string) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 760 } });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  const res = await page.goto(`${SITE}/country/${slug}`, { waitUntil: "load", timeout: 40_000 }).catch(() => null);
  if (!res?.ok()) return void all.push({ country: slug, name: "(page)", about: "", ok: false, after: 0, how: "", says: `page ${res?.status() ?? "no answer"}` });
  await pause(1500);
  const cards = await page.locator("main article").evaluateAll((list) => list.map((a) => ({ name: a.querySelector("h3")?.textContent ?? "", about: a.querySelector("p")?.textContent ?? "", label: a.querySelector("button")?.getAttribute("aria-label") ?? "" })));
  for (const [i, card] of cards.slice(0, PER).entries()) {
    await page.goto(`${SITE}/country/${slug}`, { waitUntil: "load", timeout: 40_000 }).catch(() => null);
    await pause(900);
    const button = page.getByRole("button", { name: card.label, exact: true }).first();
    const from = Date.now();
    await button.click({ timeout: 8_000 }).catch((e: Error) => errors.push(e.message.slice(0, 120)));
    let seen: Seen = { country: slug, name: card.name, about: card.about, ok: false, after: 0, how: "", says: "nothing came" };
    let first = -1;
    while ((Date.now() - from) / 1000 < PATIENCE) {
      await pause(700);
      const { own, inside } = await state(page);
      const after = Math.round((Date.now() - from) / 100) / 10;
      const at = inside ?? own;
      const note = own?.note ?? "";
      if (own?.trouble) { seen = { ...seen, after, how: "trouble", says: "isn’t showing here right now" }; break; }
      if (inside?.says) { seen = { ...seen, after, how: "YouTube", says: inside.says }; if (after > 8) break; continue; }
      if (at && at.ready >= 2 && at.time >= 0) {
        if (first < 0) first = at.time;
        else if (at.time - first > 1) { seen = { ...seen, ok: true, after, how: inside ? "YouTube" : "stream", says: `${at.lines} lines ${inside?.title ?? ""} ${note}`.trim() }; break; }
      }
      seen.says = inside ? `YouTube waits: ready ${inside.ready}, ${inside.title}` : `stream waits: ready ${own?.ready}`;
    }
    all.push(seen);
    await page.screenshot({ path: `result/${slug}-${String(i + 1).padStart(2, "0")}.jpg`, type: "jpeg", quality: 55 }).catch(() => {});
    console.log(`${seen.ok ? "OK  " : "FAIL"} ${slug} | ${seen.name} | ${seen.about} | ${seen.after} s | ${seen.how} | ${seen.says}`);
  }
  if (errors.length) console.log(slug, "errors:", [...new Set(errors)].slice(0, 5).join(" || "));
  await context.close();
}
let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => { while (next < countries.length) await visit(countries[next++]).catch((e: Error) => console.log("passed over", e.message.slice(0, 100))); }));
await writeFile("result/seen.json", JSON.stringify(all, null, 1));
await browser.close();
process.exit(0);
