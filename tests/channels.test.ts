import { describe, expect, it } from "vitest";
import { isOwnStream, ownDomain, parseCsv, reachOf, readEntries, type Channel, type Row } from "@/lib/channel-rules";
import { byStanding, firstOf, inOrder, plays } from "@/lib/main-stations";
import { firstVariant } from "@/lib/playlist";
import { isForOneVisit, tidy } from "@/lib/proof";
import { CHANNELS, CHANNELS_AT } from "@/lib/tv";
import { ENOUGH, addPrograms, type Found } from "@/lib/programs";
import { applyWatched, countMissed, inTheDark, type Watched } from "@/lib/watched";
import official from "../data/official.json";
import blockedHere from "@/content/left-out.json";
import notTheirs from "@/content/not-theirs.json";
import tubes from "@/data/tubes.json";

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
      if (c.tube) {
        expect(c.tube, c.id).toMatch(/^UC[\w-]{22}$/);
        expect(notTheirs as string[], c.id).not.toContain(c.tube);
        expect(tubes, "the Worker answers for it").toHaveProperty(c.tube);
      }
      if (c.programs && !c.url) {
        expect([c.tube, c.video, c.twitch, c.home, c.doubt, c.part], c.id).toEqual([expect.any(String), undefined, undefined, undefined, undefined, undefined]);
        continue;
      }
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
    expect(applyWatched([c("a"), c("d", { video: "x", url: "" })], {}, () => true).channels).toEqual([c("d", { video: "x", url: "" })]);
    expect(applyWatched([c("a")], {}, () => false).channels).toEqual([c("a")]);
  });
  it("takes off what showed nothing for three days, without waiting for the next list", () => {
    expect(after(c("a"), { ok: false, why: "nothing came", missed: 2 })).toEqual(c("a", { doubt: true }));
    expect(after(c("a"), { ok: false, why: "nothing came", missed: 3 })).toBeUndefined();
    expect(after(c("a"), { ok: false, why: "fragLoadError 403", missed: 3 })).toEqual(c("a", { home: true }));
  });
  it("leaves a station its newest programs when its stream goes", () => {
    const station = { tube: "UCx", programs: true };
    expect(after(c("a", { ...station, doubt: true }), { ok: false, why: "nothing came" })).toEqual(c("a", { ...station, url: "" }));
    expect(after(c("a", { ...station, url: "" }), { ok: false, why: "nothing came" })).toEqual(c("a", { ...station, url: "" }));
  });
  it("counts the days without a picture, and passes over a channel from the second on", () => {
    const [dead, closed, fine]: Watched[] = [{ ok: false, why: "nothing came" }, { ok: false, why: "fragLoadError 403" }, { ok: true, lines: 720 }];
    const first = countMissed({ dead, closed, fine, mute: { ok: true, lines: 0 } }, {}, "2027-01-01T08:00:00Z");
    expect(inTheDark(first)).toEqual([]);
    const sameDay = countMissed({ dead, closed, fine }, first, "2027-01-01T20:00:00Z");
    expect(inTheDark(sameDay)).toEqual([]);
    const second = countMissed({ dead, closed, fine, mute: { ok: true, lines: 0 } }, first, "2027-01-02T08:00:00Z");
    expect(inTheDark(second)).toEqual(["dead", "mute"]);
    expect(second.closed.missed).toBe(2);
    expect(inTheDark(countMissed({ dead: fine, closed, fine }, second, "2027-01-03T08:00:00Z"))).toEqual([]);
  });
});

describe("the order within a country", () => {
  const c = (id: string, more: Partial<Channel> = {}): Channel => ({ id, name: id, country: "TG", categories: ["general"], site: "", url: `https://${id}.example/a.m3u8`, ...more });
  const ids = (list: Channel[], own = "", dark: string[] = []) => inOrder(list, own, new Set(dark)).map((x) => x.id).join(" ");
  const [live, sermon, hours, closed, doubtful] = [c("live"), c("sermon", { categories: ["religious"] }), c("hours", { part: true }), c("closed", { home: true }), c("doubtful", { doubt: true })];
  const programs = c("programs", { url: "", tube: "UCx", programs: true });
  const spare = c("spare", { home: true, tube: "UCy", programs: true });

  it("begins with what is live, whatever else there is", () => {
    expect(ids([closed, doubtful, hours, sermon, live])).toBe("live hours sermon doubtful closed");
    expect(ids([closed, programs, sermon])).toBe("programs sermon closed");
    expect(ids([doubtful, sermon])).toBe("sermon doubtful");
  });
  it("passes over what showed no picture in the last days, until it is back", () => {
    expect(ids([live, hours], "", ["live"])).toBe("hours live");
    expect(ids([live, spare], "", ["live", "spare"])).toBe("spare live"); // it has its programs
    expect(ids([live, hours], "TG", ["live"])).toBe("hours live"); // it used to play abroad, so it is off the air at home too
    expect(ids([closed, hours], "TG", ["closed"])).toBe("closed hours"); // the test was not in Togo
  });
  it("knows that at home more plays", () => {
    expect(ids([hours, closed])).toBe("hours closed");
    expect(ids([hours, closed], "TG")).toBe("closed hours");
    expect([reachOf(closed), reachOf(closed, "TG"), reachOf(spare), reachOf(programs), reachOf(doubtful)]).toEqual([3, 0, 1, 1, 2]);
  });
  it("starts with something that plays wherever there is anything", () => {
    for (const [code, list] of Map.groupBy(CHANNELS, (x) => x.country)) {
      const good = list.filter((x) => plays(x)).length;
      expect(list.slice(0, good).every((x) => plays(x)), code).toBe(true);
      expect(firstOf(list)).toBe(list[0]);
      // After the first one, those that people know come before the others.
      const standing = byStanding();
      for (let i = 2; i < good; i++) expect(standing(list[i - 1], list[i]), list[i].id).toBeLessThanOrEqual(0);
    }
  });
});

describe("the newest programs of stations without a stream", () => {
  const station = (id: string, country = "TG", categories = "general") => row(id, { country, categories, website: `https://${id}.tg/` });
  /** Without a name here, the channel has that of the station. */
  const found = (tube: string, more: Partial<Found> = {}): Found => ({ tube, by: "website", links: false, name: "", about: "", followers: 9, videos: 99, usable: 30, newest: "2026-12-30", minutes: 20, titles: [], ...more });
  const add = (channels: Channel[], list: Record<string, Found>, rows: [string, Row][], known: string[] = []) =>
    addPrograms(channels, Object.fromEntries(Object.entries(list).map(([id, f]) => [id, { ...f, name: f.name || id }])), new Map(rows), new Set(known), "2027-01-01");
  const live = (id: string, country = "TG"): Channel => ({ id, name: id, country, categories: [], site: "", url: `https://${id}.example/a.m3u8` });

  it("come from the station's own channel, and only while that is alive", () => {
    const rows = ["good", "old", "few", "guess", "named", "looked"].map((id) => station(id));
    const list = { good: found("1"), old: found("2", { newest: "2026-03-01" }), few: found("3", { usable: 3 }), guess: found("4", { by: "search" }), named: found("5", { by: "search", links: true }), looked: found("6", { by: "search" }) };
    const { channels, added, passed } = add([live("a"), live("b")], list, rows, ["looked"]);
    expect(added).toEqual(["good", "named", "looked"]);
    expect(Object.keys(passed)).toEqual(["old", "few", "guess"]);
    expect(channels.find((c) => c.id === "good")).toMatchObject({ url: "", tube: "1", programs: true, country: "TG" });
  });
  it("do not come from a channel with another name, unless somebody has looked at it, nor from one with clips only", () => {
    const list = { sister: found("1", { name: "Head Office" }), script: found("2", { name: "Беларусь 2" }), trailers: found("3", { minutes: 2 }) };
    const { added, passed } = add([], list, ["sister", "script", "trailers"].map((id) => station(id)), ["script"]);
    expect(added).toEqual(["script"]);
    expect(passed).toEqual({ sister: "it has another name", trailers: "clips" });
  });
  it("may be older where a country has little else", () => {
    expect(add([live("a")], { old: found("2", { newest: "2026-03-01" }) }, [station("old")]).added).toEqual(["old"]);
    expect(add([live("a")], { old: found("2", { newest: "2025-03-01" }) }, [station("old")]).added).toEqual([]);
  });
  it("may be of any age where a country has nothing at all, and then it is the newest of them", () => {
    const rows = ["older", "newer", "few"].map((id) => station(id));
    const list = { older: found("1", { newest: "2020-06-18" }), newer: found("2", { newest: "2023-06-07" }), few: found("3", { usable: 4 }) };
    const first = add([], list, rows);
    expect(first.added).toEqual(["newer"]);
    expect(first.passed).toEqual({ older: "nothing new since 2020-06-18", few: "4 programs that play everywhere" });
    expect(add(first.channels, list, rows).channels).toEqual(first.channels);
    expect(add([...first.channels, live("a")], list, rows).added).toEqual([]);
    expect(add([], { ...list, now: found("4") }, [...rows, station("now")]).added).toEqual(["now"]);
  });
  it("are left out where enough plays, and for the same channel under two names", () => {
    const many = Array.from({ length: ENOUGH }, (_, i) => live(`c${i}`));
    expect(add(many, { x: found("1") }, [station("x")]).added).toEqual([]);
    expect(add([], { x: found("1"), y: found("1") }, [station("x"), station("y")]).added).toEqual(["x"]);
    expect(add([live("a")], { church: found("1") }, [station("church", "TG", "religious")]).added).toEqual([]);
  });
  it("come in even where enough plays if the station is one of the best known", () => {
    const many = Array.from({ length: ENOUGH }, (_, i) => live(`c${i}`));
    const list = { x: found("1", { name: "x" }), old: found("2", { name: "old", newest: "2026-09-01" }) };
    expect(addPrograms(many, list, new Map([station("x"), station("old")]), new Set(), "2027-01-01", new Set(["x", "old"])).added).toEqual(["x"]);
  });
  it("count together with those of an earlier time", () => {
    const earlier = add([], Object.fromEntries(Array.from({ length: ENOUGH }, (_, i) => [`e${i}`, found(`T${i}`)])), Array.from({ length: ENOUGH }, (_, i) => station(`e${i}`))).channels;
    expect(earlier).toHaveLength(ENOUGH);
    expect(add(earlier, { x: found("X") }, [station("x")]).added).toEqual([]);
    expect(add(earlier.slice(1), { x: found("X") }, [station("x")]).added).toEqual(["x"]);
    expect(add(earlier.slice(1), { x: found("T3") }, [station("x")]).added).toEqual([]); // e3 has that channel
    expect(add(earlier, { e0: found("T0") }, [station("e0")])).toMatchObject({ added: ["e0"], channels: earlier });
  });
  it("stand in for a stream that is closed to others, and go when they stop", () => {
    const closed = { ...live("x"), home: true as const };
    const { channels } = add([closed], { x: found("1") }, [station("x")]);
    expect(channels).toEqual([{ ...closed, tube: "1", programs: true }]);
    expect(add(channels, { x: found("1", { usable: 0 }) }, [station("x")]).channels).toEqual([closed]);
    const only = add([], { x: found("1") }, [station("x")]).channels;
    expect(add(only, { x: found("1", { usable: 0 }) }, [station("x")]).channels).toEqual([]);
  });
});
