import { describe, expect, it } from "vitest";
import { PAUSE, isTrailer, mixed, programme, runs, type Film } from "@/lib/cinema";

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
