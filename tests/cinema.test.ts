import { describe, expect, it } from "vitest";
import { MAKERS, ROOMS } from "@/content/film-makers";
import { PAUSE, isFilm, isTrailer, mixed, programme, runs, shortTitle, type Film } from "@/lib/cinema";

const film = (id: string, seconds: number, by = "x"): Film => ({ id, title: id, by, seconds, at: "2026-01-01" });
const films = [film("a", 90), film("b", 50), film("c", 190)];
const round = (100 + 60 + 200) * 1000;

describe("a cinema room", () => {
  it("shows what the clock says, for everybody", () => {
    expect(programme(films, 0)[0]).toEqual({ film: films[0], from: 0, to: 100_000 });
    expect(programme(films, 99_999)[0].film.id).toBe("a");
    expect(programme(films, 100_000)[0]).toMatchObject({ film: { id: "b" }, from: 100_000 });
    expect(programme(films, 7 * round + 170_000)[0]).toMatchObject({ film: { id: "c" }, from: 7 * round + 160_000 });
  });
  it("goes on for ever without a gap", () => {
    const now = Date.UTC(2027, 0, 15, 12);
    const list = programme(films, now, 8);
    expect(list).toHaveLength(8);
    expect(list[0].from <= now && now < list[0].to).toBe(true);
    for (let i = 1; i < 8; i++) expect(list[i].from).toBe(list[i - 1].to);
    for (const s of list) expect(s.to - s.from).toBe((s.film.seconds + PAUSE) * 1000);
  });
  it("stays dark without films", () => expect(programme([], 5)).toEqual([]));
  it("mixes the owners", () => {
    const list = mixed([film("1", 9, "p"), film("2", 9, "p"), film("3", 9, "p"), film("4", 9, "q")]).map((f) => f.by);
    expect(list).toHaveLength(4);
    expect(list.slice(0, 3)).toContain("q");
  });
});
it("says how long a film runs", () => expect([runs(30), runs(3540), runs(3600), runs(6120)]).toEqual(["1 min", "59 min", "1 h", "1 h 42 min"]));
it("knows a trailer", () => {
  for (const t of ["Dune: Part Three | Official Trailer", "Superman - Teaser Trailer", "Le Film - Bande-annonce", "Yeni Film Fragman"]) expect(isTrailer(t), t).toBe(true);
  for (const t of ["Trailer Reaction!", "Behind the Scenes", "Official Clip", "Trailer Launch Event", "Official Gameplay Trailer"]) expect(isTrailer(t), t).toBe(false);
});
it("finds the name of a film in its title", () => {
  const names: [string, string][] = [
    ["GOLMAAL RETURNS | Full Movie (HD) | Ajay Devgn, Kareena Kapoor", "GOLMAAL RETURNS"],
    ["Romantic Family Drama Movie | Dil Hai Tumhaara | Full Movie (HD)", "Dil Hai Tumhaara"],
    ["EVERY SINGLE LIFETIME - Nigerian Movies 2026 Latest Full Movies", "EVERY SINGLE LIFETIME"],
    ["OKOSISI - UCHE MONTANA, YUL EDOCHIE, Latest 2026 Nigerian Full Movie", "OKOSISI - UCHE MONTANA, YUL EDOCHIE"],
    ["Bulandi Full Hindi Movie 4K | Anil Kapoor", "Bulandi"],
    ["The Phantom of the Opera", "The Phantom of the Opera"],
    ["Drive | Full Movie", "Drive"],
    ["Full Movie", "Full Movie"],
  ];
  for (const [title, name] of names) expect(shortTitle(title)).toBe(name);
});
it("takes whole films and nothing around them", () => {
  expect(isFilm("Drive | Full Movie", 5940, "films")).toBe(true);
  expect(isFilm("Drive | Full Movie", 1200, "films")).toBe(false);
  for (const t of ["Best of Kishore Kumar Jukebox", "Drama Season 2", "MASTER CLASS on Editing", "Ore Olorun Part 2", "Two films: Double Feature"]) expect(isFilm(t, 6000, "films"), t).toBe(false);
  expect(isFilm("Packages | Sci-Fi Short Film | DUST", 480, "shorts")).toBe(true);
});
it("has no channel twice, and a room for every film owner", () => {
  expect(new Set(MAKERS.map((m) => m.channel)).size).toBe(MAKERS.length);
  expect(new Set(MAKERS.map((m) => m.slug)).size).toBe(MAKERS.length);
  for (const m of MAKERS) {
    expect(m.channel).toMatch(/^UC[\w-]{22}$/);
    if (m.shows !== "trailers") expect(ROOMS.map((r) => r.slug)).toContain(m.room);
  }
});
