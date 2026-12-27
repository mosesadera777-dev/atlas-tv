import { describe, expect, it } from "vitest";
import { mostWatched } from "@/lib/cinema";
import boxOffice from "@/data/box-office.json";
import years from "@/data/film-years.json";
import { arrange, inYears, letterOf } from "@/lib/arrange";
import { formatMillions } from "@/lib/format";
import { highestGrossing, isAbout, plainTitle, wikiUrl, type BoxOffice } from "@/lib/box-office";
import { filmYear } from "@/lib/film-year";
import { ALL_FILMS, OPEN_ROOMS } from "@/lib/movies";
import { yearInTitle } from "@/lib/year-in-title";

describe("order by year and letter", () => {
  const list = [
    { n: "The Zoo", y: 1999 },
    { n: "Émile", y: undefined },
    { n: "12 Men", y: 2020 },
    { n: "apple", y: 2020 },
  ];
  const by = (order: Parameters<typeof arrange>[1]) => arrange(list, order, (x) => x.n, (x) => x.y).map((x) => x.n);
  it("sorts", () => {
    expect(by("")).toEqual(["The Zoo", "Émile", "12 Men", "apple"]);
    expect(by("a-z")).toEqual(["apple", "Émile", "The Zoo", "12 Men"]);
    expect(by("year-down")).toEqual(["apple", "12 Men", "The Zoo", "Émile"]);
    expect(by("year-up")).toEqual(["The Zoo", "apple", "12 Men", "Émile"]);
  });
  it("finds the first letter", () => {
    expect(["The General (1926)", "Émile", "“Quoted”", "아아", "0-41*", "A Trip", "A"].map(letterOf)).toEqual(["G", "E", "Q", "#", "#", "T", "A"]);
  });
  it("knows years and decades", () => {
    expect([inYears(1994, "1990s"), inYears(2000, "1990s"), inYears(2026, "2026"), inYears(undefined, "2026")]).toEqual([true, false, true, false]);
  });
  it("reads the year of a film from its title, but not a number", () => {
    expect(yearInTitle("Taskari (2025) New South Movie 2024")).toBe(2025);
    expect(yearInTitle("Skateboard or Die | FULL MOVIE | 2018 | Action")).toBe(2018);
    expect(yearInTitle("Miracle Dogs | Full Movie")).toBeUndefined();
    expect(yearInTitle("Space 2049 | Full Movie")).toBeUndefined();
  });
  it("knows no film that is newer than its video", () => {
    for (const f of ALL_FILMS) {
      const year = filmYear(f);
      if (year && (years as Record<string, number>)[f.id]) expect(year, f.title).toBeLessThanOrEqual(Number(f.at.slice(0, 4)));
    }
    expect(ALL_FILMS.filter((f) => filmYear(f)).length).toBeGreaterThan(400);
  });
  it("has the old classics in the menus", () => {
    expect(OPEN_ROOMS.map((r) => r.slug)).toContain("classics");
    expect(ALL_FILMS.some((f) => f.title.startsWith("The General (1926)"))).toBe(true);
  });
});

describe("box office", () => {
  it("matches a trailer only with its own film", () => {
    expect(isAbout("Dune: Part Three | Official Trailer", "Dune: Part Three")).toBe(true);
    expect(isAbout("The King of Kings | Official Trailer", "King")).toBe(false);
    expect(isAbout("KING - Official Teaser", "King")).toBe(true);
    expect(isAbout("Primetime | Official Trailer HD | A24", "Primetime")).toBe(true);
  });
  it("names and links the film", () => {
    expect(plainTitle("King (2026 film)")).toBe("King");
    expect(plainTitle("Verity (film)")).toBe("Verity");
    expect(wikiUrl({ wiki: "King (2026 film)" })).toBe("https://en.wikipedia.org/wiki/King_(2026_film)");
  });
  it("lists the most looked up first and takes over no website", () => {
    const { films } = boxOffice as BoxOffice;
    expect(films.length).toBeGreaterThan(10);
    expect(films.map((f) => f.reads)).toEqual(films.map((f) => f.reads).toSorted((a, b) => b - a));
    expect(JSON.stringify(films)).not.toContain("http");
    for (const f of films) if (f.trailer) expect(f.from, f.title).toBeTruthy();
  });
});

it("puts the most watched films first, two of each owner in a round", () => {
  const film = (id: string, by: string, views?: number) => ({ id, title: id, by, seconds: 1, at: "2026-01-01", ...(views && { views }) });
  expect(mostWatched([film("a", "x", 9), film("b", "x", 8), film("c", "x", 7), film("d", "y", 1), film("e", "z")]).map((f) => f.id)).toEqual(["a", "b", "d", "e", "c"]);
});
describe("the films of the year", () => {
  it("are read from Wikipedia's table, with their names and what they earned", () => {
    const text = `Intro\n==Highest-grossing films==\n{{legend}}\n{| class="wikitable"\n|+ Films<ref>{{cite web |access-date=December 17, 2026}}</ref>\n|-\n! Rank !! Title\n|-\n!1\n| style="background:#b6fcb6;" | ''[[Spider-Man: Brand New Day]]'' {{†}}\n| [[Sony Pictures|Sony]]\n|$2,540,668,328\n|-\n!2\n|''[[The Odyssey (2026 film)|The Odyssey]]'' \n| [[Universal Pictures|Universal]]\n|$1,812,666,310\n|}\n===Records===\n* ''[[Another]]'' made $75,000,000`;
    expect(highestGrossing(text)).toEqual([
      { title: "Spider-Man: Brand New Day", wiki: "Spider-Man: Brand New Day", gross: 2_540_668_328 },
      { title: "The Odyssey", wiki: "The Odyssey (2026 film)", gross: 1_812_666_310 },
    ]);
    expect(highestGrossing("The article has changed")).toEqual([]);
    expect(formatMillions(2_540_668_328)).toBe("$2.54 billion");
    expect(formatMillions(41_900_000)).toBe("$41.9 million");
  });
});
