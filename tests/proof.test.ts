import { describe, expect, it } from "vitest";
import { closed, nextPages, plain, streamsOn, vouchesFor, youtubeOn } from "@/lib/proof";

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
