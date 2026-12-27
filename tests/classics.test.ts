import { describe, expect, it } from "vitest";
import { CLASSICS } from "@/content/classics";
import classics from "@/data/classics.json";
import { archiveId, archivePicture, archiveUrl, onArchive } from "@/lib/archive";
import { programme, shortTitle } from "@/lib/cinema";
import { onDailymotion, pictureOf } from "@/lib/dailymotion";
import { FILMS_IN } from "@/lib/movies";

describe("old classics", () => {
  it("lists only films from before 1931, each once", () => {
    for (const c of CLASSICS) expect(c.year, c.title).toBeLessThan(1931);
    expect(new Set(CLASSICS.map((c) => c.id)).size).toBe(CLASSICS.length);
  });
  it("was checked after the last change of the list", () => {
    const listed = new Set(CLASSICS.map((c) => archiveId(c.id)));
    expect(classics.films.filter((f) => !listed.has(f.id))).toEqual([]);
    expect(classics.films.length).toBeGreaterThan(40);
  });
  it("opens the Archive's player at the scene that the room has reached", () => {
    const id = archiveId("Gertie");
    expect(onArchive(id)).toBe(true);
    expect(onDailymotion(id)).toBe(false);
    expect(onArchive("8w3rP0jWbcA")).toBe(false);
    expect(archiveUrl(id)).toBe("https://archive.org/embed/Gertie?autoplay=1");
    expect(archiveUrl(id, 90.7)).toBe("https://archive.org/embed/Gertie?autoplay=1&start=90");
    expect(pictureOf(id)).toBe(archivePicture(id));
  });
  it("runs as a room", () => {
    const films = FILMS_IN.classics;
    expect(shortTitle(films[0].title)).toBe("The General (1926)");
    expect(programme(films, Date.now(), 3)).toHaveLength(3);
  });
});
