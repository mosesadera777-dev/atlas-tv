import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const FILES = ["src/config/place.ts", "wrangler.jsonc", "public/_headers", "public/manifest.webmanifest"];

describe("the move to atlas-radio.com/tv", () => {
  it("changes every setting, can be repeated, and can be undone without a trace", () => {
    const copy = mkdtempSync(path.join(tmpdir(), "move-"));
    for (const f of FILES) cpSync(f, path.join(copy, f), { recursive: true });
    const read = () => FILES.map((f) => readFileSync(path.join(copy, f), "utf8"));
    const move = (to: string) => execFileSync(process.execPath, ["scripts/move.mjs", to, copy]);
    move("own");
    const own = read();
    move("radio");
    const radio = read();
    expect(radio[0]).toContain('= "radio";');
    expect(radio[1]).toMatch(/"pattern": "atlas-radio\.com\/tv\*"[\s\S]+"\/tv\/api\/\*"[\s\S]+"base_path": "\/tv"/);
    for (const line of radio[2].split("\n")) if (line.startsWith("/")) expect(line).toMatch(/^\/tv\//);
    // Only the copies on workers.dev stay out of search results, and only when the site does not live there.
    expect([own[2], radio[2]].map((text) => text.includes("https://:worker.mosesadera777.workers.dev/*"))).toEqual([false, true]);
    const manifest = JSON.parse(radio[3]) as { id: string; scope: string; icons: { src: string }[] };
    expect([manifest.id, manifest.scope]).toEqual(["/tv/", "/"]); // the switch to the radio stays inside the app
    for (const i of manifest.icons) expect(i.src).toMatch(/^\/tv\/icons\//);
    move("radio");
    expect(read()).toEqual(radio);
    move("own");
    expect(read()).toEqual(own);
  });
});

it("plain links carry the folder of the site, which only the links of Next.js get by themselves", () => {
  const pages = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx"));
  expect(pages.length).toBeGreaterThan(50);
  for (const file of pages) expect(readFileSync(path.join("src", file), "utf8"), file).not.toMatch(/<a\s[^<]*?href=(?:"\/|\{"\/|\{`\/)/);
});

describe("the Worker after the move", () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });
  it("answers under /tv, sends old links on, and keeps the old service address", async () => {
    vi.resetModules();
    vi.stubGlobal("caches", { default: { match: async () => Response.json([]), put: async () => {} } });
    vi.doMock("../src/config/place.ts", () => ({ PLACE: "radio" }));
    const { default: worker } = await import("../worker/index");
    const files = { fetch: async (r: Request) => new Response(`file ${new URL(r.url).pathname}`) };
    const get = (url: string) => worker.fetch(new Request(url) as never, { ASSETS: files } as never, {} as never);
    expect(await (await get("https://atlas-radio.com/tv/api/stations")).json()).toHaveProperty("open");
    expect(await (await get("https://atlas-radio.com/tv")).text()).toBe("file /tv");
    expect(await (await get("https://atlas-radio.com/tv/about")).text()).toBe("file /tv/about");
    expect(await (await get("https://atlas-radio.com/tvx")).text()).toBe("file /tv/tvx"); // which does not exist, so the page says so
    const old = await get("https://atlas-tv.mosesadera777.workers.dev/predictor/slips?a=1");
    expect([old.status, old.headers.get("location")]).toEqual([301, "https://atlas-radio.com/tv/predictor/slips?a=1"]);
    expect(old.headers.get("cache-control")).toBe("public, max-age=3600"); // so that the move could be undone
    expect((await get("https://atlas-tv.mosesadera777.workers.dev/")).headers.get("location")).toBe("https://atlas-radio.com/tv/");
    expect((await get("https://atlas-tv.mosesadera777.workers.dev/api/stations")).status).toBe(200);
    vi.doUnmock("../src/config/place.ts");
  });
});
