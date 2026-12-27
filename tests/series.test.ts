import { describe, expect, it } from "vitest";
import { SERIES_FROM, SERIES_MAKERS } from "@/content/series-makers";
import { closedIn, episodeNumber, fullName, isClosed, plainName, seriesName, slugOf, toEpisodes } from "@/lib/series";
import type { Listed } from "@/lib/library-types";

const video = (id: string, title: string, seconds = 2400, more: Partial<Listed> = {}): Listed => ({ id, title, at: "2026-12-01T00:00:00Z", channel: "c", seconds, views: 0, ...more });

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
  it("leaves out what hardly anybody may see, and lists that are no series", () => {
    const list = [1, 2, 3, 4].map((n) => video(`e${n}`, `Show Episode ${n}`));
    expect(toEpisodes([...list, video("x", "Show Episode 5", 2400, { allowed: ["DE"] })], false)).toHaveLength(4);
    expect(toEpisodes([...list, video("y", "Show Episode 6"), ...Array.from({ length: 12 }, (_, i) => video(`p${i}`, "Show Promo", 30))], false)).toHaveLength(5);
    expect(toEpisodes(list.map((v) => ({ ...v, seconds: 200 })), false)).toBeNull();
    expect(toEpisodes(["Big day", "The cat", "At sea"].map((t) => video(t, t)), false)).toBeNull();
    expect(toEpisodes(["Big day", "The cat", "At sea"].map((t) => video(t, t, 420)), true)).toHaveLength(3);
  });
  it("says where it is closed", () => {
    const list = [1, 2, 3].map((n) => video(`e${n}`, `Show Episode ${n}`, 2400, n < 3 ? { blocked: ["GB", "IE"] } : {}));
    const closed = closedIn(list, toEpisodes(list, false)!);
    expect(closed).toEqual({ not: ["GB", "IE"] });
    expect([isClosed(closed, "GB"), isClosed(closed, "KE"), isClosed(closed, ""), isClosed({ only: ["US"] }, "KE"), isClosed({}, "KE")]).toEqual([true, false, false, true, false]);
  });
  it("has a clean name and address", () => {
    expect(seriesName("Kabli Pulao [Eng Sub] - All Episodes | HD")).toBe("Kabli Pulao");
    expect(seriesName("Mere Humsafar")).toBe("Mere Humsafar");
    expect(fullName(seriesName("Season 22 - Full Episodes"), "Taskmaster")).toBe("Taskmaster: Season 22");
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

describe("names and episodes for everybody", () => {
  it("takes pictures and marks out of names", () => {
    expect(plainName("Masha and the Bear: Season 7 🤗")).toBe("Masha and the Bear: Season 7");
    expect(plainName("Tomasa Te Quiero ❤️")).toBe("Tomasa Te Quiero");
    expect(plainName("Кроши 2")).toBe("Кроши 2");
    expect(plainName("30 Saniye")).toBe("30 Saniye");
  });
  it("leaves out videos for paying members", () => {
    const videos = [1, 2, 3, 4].map((n) => ({ id: `v${n}`, title: `【Kiwi Only | FULL】The Guangzhou Age | EP0${n}`, at: "2026-12-01", channel: "x", seconds: 2700, views: 1 }));
    expect(toEpisodes(videos, false)).toBeNull();
    expect(toEpisodes(videos.map((v) => ({ ...v, title: v.title.replace("Kiwi Only | ", "") })), false)).toHaveLength(4);
  });
});
