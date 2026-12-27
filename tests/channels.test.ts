import { describe, expect, it } from "vitest";
import { isOwnStream, ownDomain, parseCsv, readEntries, type Row } from "@/lib/channel-rules";
import { byStanding } from "@/lib/main-stations";
import { firstVariant } from "@/lib/playlist";
import { isForOneVisit, tidy } from "@/lib/proof";
import { CHANNELS, CHANNELS_AT } from "@/lib/tv";
import { applyWatched, order } from "@/lib/watched";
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
      if (c.twitch) {
        expect([(official.twitch as Record<string, string>)[c.id], c.url], c.id).toEqual([c.twitch, ""]);
        continue;
      }
      expect(c.url.startsWith("https://"), c.id).toBe(true);
      expect(isOwnStream(c.url, c.site) || vouched(c.id).some((url) => tidy(url) === c.url), c.id).toBe(true);
      expect(isForOneVisit(c.url, Date.parse(CHANNELS_AT) / 1000), c.id).toBe(false);
    }
  });
});

it("reads quoted CSV fields", () => expect(parseCsv('a,b\n"x, ""y""",2\n')).toEqual([{ a: 'x, "y"', b: "2" }]));
it("finds the first quality of a stream", () => {
  expect(firstVariant("#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nlow/index.m3u8\n", "https://a.tv/x/master.m3u8")).toBe("https://a.tv/x/low/index.m3u8");
  expect(firstVariant("#EXTM3U\n#EXTINF:2,\n1.ts\n", "https://a.tv/x.m3u8")).toBeNull();
});

describe("what a real browser saw", () => {
  const c = (id: string, more: object = {}) => ({ id, name: id, country: "KE", categories: [], site: "", url: `https://${id}.example/a.m3u8`, ...more });
  const after = (channel: ReturnType<typeof c>, seen: object) => applyWatched([channel], { [channel.id]: seen as never }).channels[0];
  it("trusts a moving picture more than anything else", () => {
    expect(after(c("a", { doubt: true, home: true }), { ok: true, lines: 720 })).toEqual(c("a"));
  });
  it("gives a channel without a picture one more chance", () => {
    const once = after(c("a"), { ok: false, why: "manifestLoadError 404" });
    expect(once).toEqual(c("a", { doubt: true }));
    expect(after(once, { ok: false, why: "nothing came" })).toBeUndefined();
    expect(after(c("a"), { ok: false, why: "keyLoadError" })).toEqual(c("a", { doubt: true }));
    expect(after(c("a"), { ok: true, lines: 0 })).toEqual(c("a", { doubt: true }));
  });
  it("takes off what no browser can play", () => {
    for (const why of ["manifestIncompatibleCodecsError", "bufferAddCodecError"]) expect(after(c("a"), { ok: false, why })).toBeUndefined();
  });
  it("knows when a channel is only closed to the country of the test", () => {
    expect(after(c("a"), { ok: false, why: "fragLoadError 403" })).toEqual(c("a", { home: true }));
    expect(after(c("a", { home: true }), { ok: false, why: "manifestLoadError" })).toEqual(c("a", { home: true }));
    expect(after(c("a", { country: "US" }), { ok: false, why: "fragLoadError 403" })).toEqual(c("a", { country: "US", doubt: true }));
  });
  it("does not add a new channel without a picture", () => {
    const seen = { a: { ok: false, why: "manifestLoadError 404" }, b: { ok: false, why: "manifestLoadError 403" }, c: { ok: true, lines: 480, native: true as const } };
    expect(applyWatched([c("a"), c("b"), c("c")], seen, () => true).channels).toEqual([c("c", { native: true }), c("b", { home: true })]);
    // Nor one that nobody has looked at yet, while one on the site stays without a new test.
    expect(applyWatched([c("a"), c("d", { video: "x" })], {}, () => true).channels).toEqual([c("d", { video: "x" })]);
    expect(applyWatched([c("a")], {}, () => false).channels).toEqual([c("a")]);
  });
  it("lists the stations people know first in every country, then what plays, then the doubtful, then what plays at home only", () => {
    const standing = byStanding();
    for (let i = 1; i < CHANNELS.length; i++) {
      const [before, c] = [CHANNELS[i - 1], CHANNELS[i]];
      if (c.country === before.country) expect(standing(before, c) || order(before) - order(c), c.id).toBeLessThanOrEqual(0);
    }
  });
});
