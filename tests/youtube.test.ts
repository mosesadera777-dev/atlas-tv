import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { embedUrl, isGone, isRefused, programsUrl } from "@/lib/youtube";
import { cannotPlay, doubt, play, stop, usePlayer } from "@/store/player";

describe("videos play on the site", () => {
  it("in YouTube's embedded player, told which site it is on", () => {
    const url = new URL(embedUrl("abcdefghijk", "https://atlas.example"));
    expect(url.host + url.pathname).toBe("www.youtube.com/embed/abcdefghijk");
    expect(url.searchParams.get("origin")).toBe("https://atlas.example");
    expect(url.searchParams.get("enablejsapi")).toBe("1");
    expect(url.searchParams.has("playlist")).toBe(false);
  });
  it("one after the other, where a station is not live", () => {
    expect(new URL(embedUrl("abcdefghijk", "https://atlas.example", 0, ["bbbbbbbbbbb", "ccccccccccc"])).searchParams.get("playlist")).toBe("bbbbbbbbbbb,ccccccccccc");
    expect(new URL(programsUrl("UCabc", "https://atlas.example")).searchParams.get("list")).toBe("UULFabc");
  });
  it("without any link of ours to a video or channel on YouTube", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx"));
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) expect(readFileSync(`src/${f}`, "utf8"), f).not.toMatch(/youtube\.com\/(watch|channel|@)|youtu\.be/);
  });
  it("and says so when a video is gone, without disturbing what plays now", () => {
    expect([2, 5, 100, 101, 150, 153].filter(isGone)).toEqual([100]);
    play({ kind: "video", id: "a", name: "A", league: "uefa" });
    cannotPlay("a");
    expect(usePlayer.getState()).toMatchObject({ status: "error", refused: ["a"] });
    play({ kind: "video", id: "b", name: "B", league: "uefa" });
    cannotPlay("a");
    expect(usePlayer.getState().status).toBe("playing");
    stop();
  });
  it("but keeps YouTube's own message when that may be a request to sign in", () => {
    expect([2, 5, 100, 101, 150, 153].filter(isRefused)).toEqual([101, 150]);
    play({ kind: "video", id: "c", name: "C", league: "uefa" });
    doubt("c");
    expect(usePlayer.getState()).toMatchObject({ doubt: true, status: "playing" });
    expect(usePlayer.getState().refused).not.toContain("c");
    play({ kind: "video", id: "d", name: "D", league: "uefa" });
    doubt("c");
    expect(usePlayer.getState().doubt).toBe(false);
    stop();
  });
});
