import { describe, expect, it } from "vitest";
import { isOwnStream, ownDomain, parseCsv, readEntries, type Row } from "@/lib/channel-rules";
import { firstVariant } from "@/lib/playlist";
import { CHANNELS } from "@/lib/tv";
import official from "../data/official.json";
import blockedHere from "@/content/left-out.json";

const row = (id: string, more: Partial<Row> = {}): [string, Row] => [id, { id, name: id, country: "KE", categories: "news", is_nsfw: "FALSE", closed: "", website: "https://www.kbc.co.ke/", ...more }];
const read = (info: string, url: string, rows: [string, Row][], blocked: string[] = []) => readEntries(`#EXTM3U\n#EXTINF:-1 ${info}\n${url}\n`, new Map(rows), new Set(blocked)).filter((e) => isOwnStream(e.url, e.site));

describe("which channels may be listed", () => {
  it("takes a stream from the broadcaster's own domain", () => {
    expect(read('tvg-id="KBC.ke@SD",KBC (720p)', "https://live.kbc.co.ke/a/index.m3u8", [row("KBC.ke")])).toHaveLength(1);
  });
  it.each([
    ["a copy on somebody else's server", 'tvg-id="KBC.ke",KBC', "https://free-tv.example.com/kbc.m3u8", {}],
    ["another site under the same ending", 'tvg-id="KBC.ke",KBC', "https://pirate.co.ke/kbc.m3u8", {}],
    ["a look-alike domain", 'tvg-id="KBC.ke",KBC', "https://notkbc.co.ke/kbc.m3u8", {}],
    ["a stream without encryption", 'tvg-id="KBC.ke",KBC', "http://live.kbc.co.ke/a.m3u8", {}],
    ["a film channel", 'tvg-id="KBC.ke",KBC', "https://live.kbc.co.ke/a.m3u8", { categories: "general;movies" }],
    ["an adult channel", 'tvg-id="KBC.ke",KBC', "https://live.kbc.co.ke/a.m3u8", { is_nsfw: "TRUE" }],
    ["a channel without a known website", 'tvg-id="KBC.ke",KBC', "https://live.kbc.co.ke/a.m3u8", { website: "" }],
    ["an unknown channel", 'tvg-id="Other.ke",Other', "https://live.kbc.co.ke/a.m3u8", {}],
  ])("leaves out %s", (_, info, url, more) => expect(read(info, url, [row("KBC.ke", more)])).toHaveLength(0));
  it("marks a stream that is blocked abroad", () => expect(read('tvg-id="KBC.ke",KBC [Geo-blocked]', "https://live.kbc.co.ke/a.m3u8", [row("KBC.ke")])[0].home).toBe(true));
  it("leaves out the blocklist and streams that need a disguise", () => {
    expect(read('tvg-id="KBC.ke",KBC', "https://live.kbc.co.ke/a.m3u8", [row("KBC.ke")], ["KBC.ke"])).toHaveLength(0);
    expect(read('tvg-id="KBC.ke",KBC\n#EXTVLCOPT:http-referrer=https://x.com', "https://live.kbc.co.ke/a.m3u8", [row("KBC.ke")])).toHaveLength(0);
  });
  it("knows who owns an address", () => {
    expect(ownDomain("https://a.b.kbc.co.ke/x")).toBe("kbc.co.ke");
    expect(ownDomain("https://hls.dw.com")).toBe("dw.com");
    expect(ownDomain("https://1.2.3.4/x")).toBeNull();
    expect(ownDomain("co.ke")).toBeNull();
  });
  it.each([
    ["https://zdf-hls-15.akamaized.net/a.m3u8", "https://www.zdf.de/", true],
    ["https://cdn-euronews.akamaized.net/a.m3u8", "https://www.euronews.com/", true],
    ["https://live-bigasia.cdnvideo.ru/a.m3u8", "https://bigasia.ru/", true],
    ["https://yletvworld.akamaized.net/a.m3u8", "https://yle.fi/", true],
    ["https://nbculocallive.akamaized.net/a.m3u8", "https://www.nbc.com/", false],
    ["https://free-tv.akamaized.net/zdf/a.m3u8", "https://www.zdf.de/", false],
    ["https://euronews.akamaized.net.example.com/a.m3u8", "https://www.euronews.com/", false],
    ["https://trace-samsunguk.amagi.tv/a.m3u8", "https://trace.tv/", false],
  ])("%s belongs to %s: %s", (url, site, own) => expect(isOwnStream(url, site)).toBe(own));
  it("holds for every channel on the site", () => {
    expect(CHANNELS.length).toBeGreaterThan(20);
    expect(new Set(CHANNELS.map((c) => c.id)).size).toBe(CHANNELS.length);
    const vouched = (id: string) => [...((official.proven as Record<string, string[]>)[id] ?? []), ...((official.seen as Record<string, string[]>)[id] ?? [])];
    for (const c of CHANNELS) {
      expect(blockedHere as string[]).not.toContain(c.id);
      if (c.video) {
        expect([c.video, c.tube, c.url], c.id).toEqual([expect.stringMatching(/^[\w-]{11}$/), expect.stringMatching(/^UC[\w-]{22}$/), ""]);
        continue;
      }
      expect(c.url.startsWith("https://"), c.id).toBe(true);
      expect(isOwnStream(c.url, c.site) || vouched(c.id).includes(c.url), c.id).toBe(true);
    }
  });
});

it("reads quoted CSV fields", () => expect(parseCsv('a,b\n"x, ""y""",2\n')).toEqual([{ a: 'x, "y"', b: "2" }]));
it("finds the first quality of a stream", () => {
  expect(firstVariant("#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nlow/index.m3u8\n", "https://a.tv/x/master.m3u8")).toBe("https://a.tv/x/low/index.m3u8");
  expect(firstVariant("#EXTM3U\n#EXTINF:2,\n1.ts\n", "https://a.tv/x.m3u8")).toBeNull();
});
