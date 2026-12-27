import { describe, expect, it } from "vitest";
import matches from "../src/content/title-matches.json";
import { formatDate } from "../src/lib/format";
import { fits, namesOf, seriesName, type Candidate } from "../src/lib/match-title";
import { seriesCards } from "../src/lib/watch";
import { HERE } from "../src/lib/watch-list";

const one = (more: Partial<Candidate>): Candidate => ({ id: 1, title: "Flower", date: "2017-04-20", minutes: 90, cast: ["Zoey Deutch", "Kathryn Hahn"], ...more });

describe("which title a film is", () => {
  it("reads the name out of what the owner wrote", () => {
    expect(namesOf("THE CODER | Omeleto")).toEqual(["the coder"]);
    expect(namesOf("Nails | Horror Short Film | ALTER")).toEqual(["nails"]);
    expect(namesOf("카인의 후예(1968) / Descendants of Cain(Cain-ui Huye) (1968)")).toContain("descendants of cain");
    expect(namesOf("Mr. & Mrs. O’Neil | Full Movie")).toContain("mr and mrs oneil");
  });
  it("reads the season out of a series", () => {
    expect(seriesName("Taskmaster: Season 22")).toEqual({ name: "Taskmaster", season: 22 });
    expect(seriesName("Udaari")).toEqual({ name: "Udaari" });
  });
  it("wants more than the same name", () => {
    const film = { title: "Flower | FULL MOVIE | Zoey Deutch | Comedy", minutes: 91 };
    expect(fits(film, [one({})])?.id).toBe(1);
    expect(fits({ ...film, title: "Flower | FULL MOVIE" }, [one({ minutes: 97 })])).toBeUndefined();
    expect(fits({ ...film, title: "Flower | FULL MOVIE", year: 2017 }, [one({ minutes: 97 })])?.id).toBe(1);
  });
  it("refuses what cannot be it", () => {
    const film = { title: "Flower | FULL MOVIE", minutes: 90 };
    expect(fits({ ...film, year: 1960 }, [one({})])).toBeUndefined();
    expect(fits({ ...film, minutes: 12, year: 2017 }, [one({})])).toBeUndefined();
    expect(fits({ ...film, posted: "2016-01-01" }, [one({})])).toBeUndefined();
    expect(fits({ ...film, year: 2017 }, [one({}), one({ id: 2 })])).toBeUndefined();
    // The day a film was put up says nothing for it.
    expect(fits({ ...film, minutes: 99, year: 2017, guessed: true }, [one({})])).toBeUndefined();
  });
});

it("reads a day with and without a time", () => {
  expect(formatDate("2026-12-26")).toBe("26 December 2026");
  expect(formatDate("2026-12-26T14:00:37Z")).toBe("26 December 2026");
});

describe("what can be watched here", () => {
  it("has films and series with pages, each film once", () => {
    expect(HERE.films.length).toBeGreaterThan(200);
    expect(new Set(HERE.films.map((f) => f.id)).size).toBe(HERE.films.length);
    expect(HERE.films.every((f) => f.id > 0 && f.name && f.video && f.from)).toBe(true);
    expect(HERE.series.length).toBeGreaterThan(5);
  });
  it("keeps to the corrections", () => {
    for (const [name, id] of Object.entries(matches)) if (id === null) expect(HERE.films.some((f) => f.video === name) || HERE.series.some((s) => s.slug === name)).toBe(false);
  });
  it("shows a series once, with the episodes of all its seasons", () => {
    const s = { id: 7, name: "Quiz: Season 2", slug: "quiz-2", season: 2, episodes: 10, from: "Quiz" };
    const cards = seriesCards([s, { ...s, name: "Quiz: Season 1", slug: "quiz-1", season: 1 }]);
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ episodes: 20, card: { title: "Quiz", kind: "tv" } });
  });
});
