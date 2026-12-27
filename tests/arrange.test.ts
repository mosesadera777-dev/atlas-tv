import { describe, expect, it } from "vitest";
import { mostWatched } from "@/lib/cinema";
import boxOffice from "@/data/box-office.json";
import years from "@/data/film-years.json";
import { arrange, inYears, letterOf } from "@/lib/arrange";
import { isAbout, plainTitle, wikiUrl, type BoxOffice } from "@/lib/box-office";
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
    expect(wikiUrl({ title: "King", date: "", reads: 1, wiki: "King (2026 film)" })).toBe("https://en.wikipedia.org/wiki/King_(2026_film)");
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
