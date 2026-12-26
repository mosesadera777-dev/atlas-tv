import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cannotPlayHere, embedUrl } from "@/lib/youtube";
import { cannotPlay, play, stop, usePlayer } from "@/store/player";

describe("videos play on the site", () => {
  it("in YouTube's embedded player, told which site it is on", () => {
    const url = new URL(embedUrl("abcdefghijk", "https://atlas.example"));
    expect(url.host + url.pathname).toBe("www.youtube-nocookie.com/embed/abcdefghijk");
    expect(url.searchParams.get("origin")).toBe("https://atlas.example");
    expect(url.searchParams.get("enablejsapi")).toBe("1");
  });
  it("without any link of ours to a video or channel on YouTube", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx"));
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) expect(readFileSync(`src/${f}`, "utf8"), f).not.toMatch(/youtube\.com\/(watch|channel|@)|youtu\.be/);
  });
  it("and says so when the owner forbids it, without disturbing what plays now", () => {
    expect([100, 101, 150].every(cannotPlayHere)).toBe(true);
    expect([2, 5, 153].some(cannotPlayHere)).toBe(false);
    play({ kind: "video", id: "a", name: "A", league: "uefa" });
    cannotPlay("a");
    expect(usePlayer.getState()).toMatchObject({ status: "error", refused: ["a"] });
    play({ kind: "video", id: "b", name: "B", league: "uefa" });
    cannotPlay("a");
    expect(usePlayer.getState().status).toBe("playing");
    stop();
  });
});
