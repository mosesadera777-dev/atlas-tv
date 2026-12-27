import { describe, expect, it } from "vitest";
import { closed, isForOneVisit, isLasting, linksTo, nextPages, plain, streamsOn, tidy, vouchesFor, youtubeOn } from "@/lib/proof";

describe("a broadcaster's page as proof", () => {
  const stream = "https://5caf24a595d94.streamlock.net:1937/8014/8014/playlist.m3u8";
  it("vouches for the stream that it plays, however it is written", () => {
    expect(vouchesFor(plain(`src: "https:\\/\\/5caf24a595d94.streamlock.net:1937\\/8014\\/8014\\/playlist.m3u8"`), stream)).toBe(true);
    expect(vouchesFor(plain(`<iframe src="https://p.example.com/?u=https%3A%2F%2F5caf24a595d94.streamlock.net:1937%2F8014%2F8014%2Fplaylist.m3u8">`), stream)).toBe(true);
    expect(vouchesFor(`<iframe src="https://mdstrm.com/live-stream/5f1b2c3d4e5f6a7b8c9d0e1f">`, "https://mdstrm.com/live-stream-playlist/5f1b2c3d4e5f6a7b8c9d0e1f.m3u8")).toBe(true);
  });
  it("does not vouch for a neighbour on the same service", () => {
    expect(vouchesFor(`"https://5caf24a595d94.streamlock.net:1937/8099/8099/playlist.m3u8"`, "https://aaaa24a595d94.streamlock.net/8014/8014/playlist.m3u8")).toBe(false);
    expect(vouchesFor(`<a href="https://mdstrm.com/">`, "https://mdstrm.com/live-stream-playlist/5f1b2c3d4e5f6a7b8c9d0e1f.m3u8")).toBe(false);
    expect(vouchesFor(`5f1b2c3d4e5f6a7b8c9d0e1f`, "https://mdstrm.com/live-stream-playlist/5f1b2c3d4e5f6a7b8c9d0e1f.m3u8")).toBe(false);
  });
  it("finds streams and YouTube channels", () => {
    expect(streamsOn(`file:"https://a.tv/x/index.m3u8?k=1", b:'https://a.tv/x/index.m3u8?k=1'`)).toEqual(["https://a.tv/x/index.m3u8?k=1"]);
    expect(youtubeOn(`youtube.com/@KBCtv youtube.com/watch?v=1 youtube.com/channel/UCNye-wNBqNL5ZzHSJj3l8Bg youtube.com/user/kbc`)).toEqual(["UCNye-wNBqNL5ZzHSJj3l8Bg", "@KBCtv", "user/kbc"]);
  });
  it("goes on to the live page and into players, but not to other sites", () => {
    const { links, frames } = nextPages(`<a href="/about">About</a><a href="/en-vivo">EN VIVO</a><a href="https://x.com/live">Live</a><iframe src="//player.host.tv/e/1"></iframe><iframe src="https://www.youtube.com/embed/1"></iframe>`, "https://canal.tv/");
    expect(links).toEqual(["https://canal.tv/en-vivo"]);
    expect(frames).toEqual(["https://player.host.tv/e/1"]);
  });
  it("survives malformed links", () => expect(nextPages(`<a href="/%ff">live</a>`, "https://a.tv/").links).toEqual(["https://a.tv/%ff"]));
  it("respects robots.txt", () => {
    const robots = "User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /private\nAllow: /private/live\n";
    expect([closed(robots, "/"), closed(robots, "/private/a"), closed(robots, "/private/live")]).toEqual([false, true, false]);
    expect(closed("User-agent: *\nDisallow: /", "/live")).toBe(true);
    expect(closed("User-agent: *\nDisallow:", "/live")).toBe(false);
  });
});

describe("what a player on a broadcaster's page asked for", () => {
  it("leaves out platforms with a player of their own, and addresses for one visitor", () => {
    for (const url of ["https://usher.ttvnw.net/api/channel/hls/kassmedia.m3u8", "https://vsd195.okcdn.ru/hls/198.m3u8", "https://a.example/bcdn_token=JF_x&token_path=a/live.m3u8", "https://a.example/live.m3u8?exp=17", "https://a.example/x/sig/ABh/expires/17/a.m3u8", "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8", "nonsense"]) expect(isLasting(url), url).toBe(false);
    expect(isLasting("https://rtcg-live-open.morescreens.com/RTCG_1_004/playlist.m3u8")).toBe(true);
  });
  it("knows an address that was made for one visit", () => {
    const now = 1_798_360_000;
    const inBase64 = (text: string) => btoa(text).replaceAll("=", "");
    for (const url of [
      "https://a.example/live/1798379390-QZt4keeBxdep7XCC5Cfjxg/almaty/llhls.m3u8",
      "https://a.example/live.m3u8?_upt=5d49c7921798367672",
      "https://a.example/live.m3u8?wowzatokenendtime=1798443690",
      "https://a.example/hls/x.m3u8?ip=20.0.113.97",
      `https://a.example/nn_live/${inBase64("chs=&uip=57.0.113.84&term=4")}/live.m3u8`,
      `https://a.example/live.m3u8?akes=x.${inBase64('{"exp":1798361031}')}.mkC9`,
    ])
      expect(isForOneVisit(url, now), url).toBe(true);
    for (const url of ["https://a.example/1826926230/index.m3u8", "https://a.example/w1793286201.m3u8", `https://a.example/${inBase64("uip=127.0.0.1&uid=cms-of-the-house")}/live.m3u8`, "https://a.example/6384196213112/live.m3u8", "https://a.example/live.m3u8"])
      expect(isForOneVisit(url, now), url).toBe(false);
  });
  it("takes off numbers against caches", () => {
    expect(tidy("https://a.example/play.m3u8?_=1798357030293")).toBe("https://a.example/play.m3u8");
    expect(tidy("https://a.example/play.m3u8?a=1&_=1798357030293")).toBe("https://a.example/play.m3u8?a=1");
    expect(tidy("https://a.example/play.m3u8?_=17&a=1")).toBe("https://a.example/play.m3u8?a=1");
    expect(tidy("https://a.example/live.m3u8?clientId=1798358139535-uF2bY&sessionId=1798358139535-w01CJ")).toBe("https://a.example/live.m3u8");
    expect(tidy("https://a.example/live.m3u8?session=LLm7RzPpeqpP62RwXTcyfQ")).toBe("https://a.example/live.m3u8");
    expect(tidy("https://a.example/live.isml/live.m3u8?t=2026-12-18T11:17:02&")).toBe("https://a.example/live.isml/live.m3u8");
    expect(tidy("https://a.example/video.m3u8?parentOrigin=https%3A%2F%2Fb.example&protocol=llhlsbeta&CMCD=cid%3D%22P%22%2Csid%3D%222c%22")).toBe("https://a.example/video.m3u8");
    expect(tidy("https://a.example/live.m3u8?t=main&id=17")).toBe("https://a.example/live.m3u8?t=main&id=17");
  });
  it("finds the page of each channel of a house", () => {
    const channels = [{ id: "DR1.dk", name: "DR1" }, { id: "DR2.dk", name: "DR2" }, { id: "Nova.dk", name: "Kanal Nova" }];
    const page = `<a href="/tv/dr1">Watch <b>DR1</b></a><a href="/tv/dr2">DR2</a><a href="/both">DR1 DR2</a><a href="https://other.example/nova">Kanal Nova</a>`;
    expect(linksTo(page, "https://www.dr.dk/", channels)).toEqual([{ id: "DR1.dk", url: "https://www.dr.dk/tv/dr1" }, { id: "DR2.dk", url: "https://www.dr.dk/tv/dr2" }]);
  });
});
