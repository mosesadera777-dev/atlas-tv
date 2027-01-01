import { beforeEach, describe, expect, it, vi } from "vitest";
import featured from "@/content/featured.json";
import type { Channel } from "@/lib/channel-rules";
import { findChannels } from "@/lib/find-channels";
import { KINDS, kindsOf } from "@/lib/kinds";
import { CHANNELS } from "@/lib/tv";
import { FEATURED } from "@/lib/tv-choices";
import { failed, neighbor, playChannel, step, usePlayer } from "@/store/player";

const make = (id: string, name: string, country = "FR", categories = ["news"], languages = ["fra"]): Channel => ({ id, name, country, categories, languages, url: `https://a.tv/${id}.m3u8`, site: "https://a.tv" });
const all = [make("a", "Télé Nord"), make("b", "France Info"), make("c", "Ma Télé", "BE", ["music"], ["fra", "nld"]), make("d", "Hôtel", "BE", [])];
const none = { query: "", continent: "", country: "", kind: "", language: "" };
const ids = (f: Partial<typeof none>) => findChannels(all, { ...none, ...f }).map((c) => c.id).join("");

describe("finding channels", () => {
  it("searches names without accents, the best match first", () => {
    expect(ids({ query: "tele" })).toBe("ac");
    expect(ids({ query: " INFO " })).toBe("b");
    expect(ids({ query: "zzz" })).toBe("");
  });
  it("knows the channels of a continent", () => {
    expect(ids({ continent: "Europe" })).toBe("abcd");
    expect(ids({ continent: "Africa" })).toBe("");
    expect(findChannels(CHANNELS, { ...none, continent: "Africa" }).some((c) => c.country === "KE")).toBe(true);
  });
  it("puts the stations people know first, and what plays at home only last, except at home", () => {
    const kenya = (own: string) => findChannels(CHANNELS, { ...none, country: "KE" }, own);
    const abroad = kenya("DE");
    expect(abroad.slice(0, 3).every((c) => !c.home)).toBe(true);
    expect(abroad.findIndex((c) => c.home)).toBe(abroad.length - abroad.filter((c) => c.home).length);
    expect(kenya("KE")[0].id).toBe("CitizenTV.ke");
    expect(kenya("KE")).toHaveLength(abroad.length);
  });
  it("combines country, kind and language", () => {
    expect(ids({})).toBe("abcd");
    expect(ids({ country: "BE" })).toBe("cd");
    expect(ids({ country: "BE", kind: "music" })).toBe("c");
    expect(ids({ language: "nld", query: "tele" })).toBe("c");
    expect(ids({ kind: "general" })).toBe("d");
  });
});

describe("the lists on the site", () => {
  it("file every channel under a kind", () => {
    expect(CHANNELS.filter((c) => kindsOf(c).length === 0).map((c) => `${c.id} ${c.categories}`)).toEqual([]);
    const covered = KINDS.flatMap((k) => k.covers);
    expect(new Set(covered).size).toBe(covered.length);
  });
  it("show each featured channel once, and only what is on the site", () => {
    expect(new Set(FEATURED.map((c) => c.id)).size).toBe(FEATURED.length);
    expect(FEATURED.slice(0, 9).map((c) => c.id)).toEqual((featured as string[]).slice(0, 9));
  });
});

describe("the next channel", () => {
  beforeEach(() => vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} }));
  it("goes through the list it was chosen from, and round again", async () => {
    playChannel(all[1], "dock", all.slice(0, 3));
    await step(1);
    expect(usePlayer.getState()).toMatchObject({ current: { id: "c" }, size: "dock" });
    await step(1);
    expect(usePlayer.getState().current?.id).toBe("a");
    await step(-1);
    expect(usePlayer.getState().current?.id).toBe("c");
  });
  it("passes over those that show nothing here, unless there is nothing else", async () => {
    const [closed, doubtful] = [{ ...all[1], home: true as const }, { ...all[2], doubt: true as const }];
    playChannel(all[0], "dock", [all[0], closed, doubtful, all[3]]);
    expect((await neighbor(1))?.id).toBe("d");
    playChannel(closed, "dock", [all[0], closed, doubtful]);
    expect((await neighbor(1))?.id).toBe("a");
    playChannel(closed, "dock", [closed, doubtful]);
    expect((await neighbor(1))?.id).toBe("c");
  });
  it("is not needed while a station has its newest programs at YouTube", () => {
    playChannel({ ...all[0], tube: "UCx", programs: true });
    expect(usePlayer.getState()).toMatchObject({ spare: false, status: "loading" });
    failed();
    expect(usePlayer.getState()).toMatchObject({ spare: true, status: "loading" });
    failed();
    expect(usePlayer.getState().status).toBe("error");
    playChannel(all[1]);
    expect(usePlayer.getState().spare).toBe(false);
    failed();
    expect(usePlayer.getState().status).toBe("error");
  });
});
