import { describe, expect, it } from "vitest";
import { SERIES_FROM, SERIES_MAKERS } from "@/content/series-makers";
import { episodeNumber, seriesName, slugOf, toEpisodes } from "@/lib/series";
import type { Listed } from "@/lib/library-types";

const video = (id: string, title: string, seconds = 2400, more: Partial<Listed> = {}): Listed => ({ id, title, at: "2026-12-01T00:00:00Z", channel: "c", seconds, ...more });

describe("a series", () => {
  it("knows the number of an episode", () => {
    const titles: [string, number | undefined][] = [
      ["Kabhi Main Kabhi Tum Episode 12 | Fahad Mustafa", 12], ["Kızılcık Şerbeti 45. Bölüm", 45], ["Pasión de Gavilanes | Capítulo 7", 7], ["[ENG SUB] Love EP03", 3], ["Barsaat S1 E5", 5], ["Mr Bean goes to town", undefined],
    ];
    for (const [title, n] of titles) expect(episodeNumber(title), title).toBe(n);
  });
  it("comes in order, once each, without what is around it", () => {
    const list = [video("b", "Show Episode 2"), video("a", "Show Episode 1"), video("t", "Show Episode 3 Promo", 40), video("c", "Show Episode 3"), video("d", "Show Episode 4"), video("d2", "Show Episode 4", 2300)];
    // two of the same number are fewer than a fifth here
    expect(toEpisodes(list, false)?.map((e) => e.id)).toEqual(["a", "b", "c", "d"]);
  });
  it("leaves out what is closed somewhere, and lists that are no series", () => {
    const list = [1, 2, 3, 4].map((n) => video(`e${n}`, `Show Episode ${n}`));
    expect(toEpisodes([...list, video("x", "Show Episode 5", 2400, { blocked: ["DE"] })], false)).toHaveLength(4);
    expect(toEpisodes(list.map((v) => ({ ...v, seconds: 200 })), false)).toBeNull();
    expect(toEpisodes(["Big day", "The cat", "At sea"].map((t) => video(t, t)), false)).toBeNull();
    expect(toEpisodes(["Big day", "The cat", "At sea"].map((t) => video(t, t, 420)), true)).toHaveLength(3);
  });
  it("has a clean name and address", () => {
    expect(seriesName("Kabli Pulao [Eng Sub] - All Episodes | HD")).toBe("Kabli Pulao");
    expect(seriesName("Mere Humsafar")).toBe("Mere Humsafar");
    expect(slugOf("Kızılcık Şerbeti")).toBe("kizilcik-serbeti");
  });
});
it("lists each owner once, from a known part of the world", () => {
  expect(new Set(SERIES_MAKERS.map((m) => m.channel)).size).toBe(SERIES_MAKERS.length);
  for (const m of SERIES_MAKERS) {
    expect(m.channel).toMatch(/^UC[\w-]{22}$/);
    expect(SERIES_FROM.map((f) => f.slug)).toContain(m.from);
  }
});
