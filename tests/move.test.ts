import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync } from "node:fs";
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
    const manifest = JSON.parse(radio[3]) as { id: string; scope: string; icons: { src: string }[] };
    expect([manifest.id, manifest.scope]).toEqual(["/tv/", "/tv/"]);
    for (const i of manifest.icons) expect(i.src).toMatch(/^\/tv\/icons\//);
    move("radio");
    expect(read()).toEqual(radio);
    move("own");
    expect(read()).toEqual(own);
  });
});

describe("the Worker after the move", () => {
  afterEach(() => vi.resetModules());
  it("answers under /tv, sends old links on, and keeps the old service address", async () => {
    vi.resetModules();
    vi.doMock("../src/config/place.ts", () => ({ PLACE: "radio" }));
    const { default: worker } = await import("../worker/index");
    const get = (url: string) => worker.fetch(new Request(url) as never, { ASSETS: { fetch: async () => new Response("page") } } as never, {} as never);
    expect(await (await get("https://atlas-radio.com/tv/api/stations")).json()).toHaveProperty("open");
    expect(await (await get("https://atlas-radio.com/tv/about")).text()).toBe("page");
    const old = await get("https://atlas-tv.mosesadera777.workers.dev/predictor/slips?a=1");
    expect([old.status, old.headers.get("location")]).toEqual([301, "https://atlas-radio.com/tv/predictor/slips?a=1"]);
    expect((await get("https://atlas-tv.mosesadera777.workers.dev/")).headers.get("location")).toBe("https://atlas-radio.com/tv/");
    expect((await get("https://atlas-tv.mosesadera777.workers.dev/api/stations")).status).toBe(200);
    vi.doUnmock("../src/config/place.ts");
  });
});
