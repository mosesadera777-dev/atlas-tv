import { describe, expect, it } from "vitest";
import { MAKERS } from "@/content/film-makers";
import { SERIES_MAKERS } from "@/content/series-makers";
import { programme } from "@/lib/cinema";
import { heat, hotRoom, mostWanted, newEpisode, openHotRooms, showName, type Demand, type Hot } from "@/lib/demand";

const now = Date.parse("2026-12-27T00:00:00Z");
const hot = (id: string, by: string, views: number, at = "2026-12-26T00:00:00Z", more: Partial<Hot> = {}): Hot => ({ id, title: id, by, views, at, seconds: 3600, ...more });

describe("what is in demand", () => {
  it("knows a show and its newest episode", () => {
    const names: [string, string][] = [
      ["Pati Brahmachari | Full Episode 504 | 26 Dec 2026 | Full HD #Newepisode | Dangal TV", "Pati Brahmachari"],
      ["Mann Sundar | 26 Dec 2026 | Full Episode 1830 | Full HD", "Mann Sundar"],
      ["NEW! Taarak Mehta Ka Ooltah Chashmah | Ep 4904 | 26 Dec 2026", "Taarak Mehta Ka Ooltah Chashmah"],
      ["BÉTÉ BÉTÉ - Saison 4 - Episode 28 **VOSTFR**", "BÉTÉ BÉTÉ - Saison 4"],
      ["Kızılcık Şerbeti 152. Bölüm", "Kızılcık Şerbeti"],
      ["Aangan Episode 12 - [Eng Sub] - 20th December 2026 - HUM TV", "Aangan"],
    ];
    for (const [title, name] of names) expect(showName(title), title).toBe(name);
    expect(newEpisode("Kızılcık Şerbeti 152. Bölüm", 8000)).toEqual({ show: "Kızılcık Şerbeti", n: 152 });
    for (const t of ["Kızılcık Şerbeti 153. Bölüm 1. Fragmanı", "NATT BI - Saison 1 - Episode 10 : Bande Annonce", "Taarak Mehta | Ep 4905 | Coming Up Next"]) expect(newEpisode(t, 2000), t).toBeNull();
    expect(newEpisode("Aangan Episode 12", 60)).toBeNull();
    const headlines: [string, string, string][] = [
      ["zee-tv", "दो Signatures का सच! - Tumm Se Tumm Tak - Full Episode 531 @zeetv", "Tumm Se Tumm Tak"],
      ["sony-sab", "Episode: 152 | Karna's Final Goodbye | Hastinapur Ke Veer | Full Episode | 25 Nov 2026", "Hastinapur Ke Veer"],
      ["sony-sab", "Pushpa Faces Varun's Anger | Pushpa Impossible | Ep 1399 | Full Episode | 25 Nov 2026", "Pushpa Impossible"],
      ["shemaroo-tv", "Karan Ne Mangi Maafi | Ekk Nayi Pehchaan | Full Episode 25 | Hindi TV Show", "Ekk Nayi Pehchaan"],
      ["rcn", "Antonio visita el palacio | Capítulo 40 | Doña Bella", "Doña Bella"],
      ["kanal-7", "Aşkın Büyüsü 🤍 | Bilmezler Ki Kalbimdesin 149. Bölüm", "Bilmezler Ki Kalbimdesin"],
      ["gma", "Dear Uge: Beki Boyfie (Full Episode 130)", "Dear Uge"],
      ["gma", "Hindi Ka Na Mag-iisa: Full Episode 44 (Stream Together)", "Hindi Ka Na Mag-iisa"],
    ];
    for (const [by, title, name] of headlines) expect(newEpisode(title, 2000, by)?.show, title).toBe(name);
  });
  it("puts first what is watched most each day, without one owner filling the list", () => {
    expect(heat(1000, "2026-12-26T00:00:00Z", now)).toBe(500);
    const list = [hot("old", "x", 5000, "2026-11-27T00:00:00Z"), hot("a", "x", 900), hot("b", "x", 800), hot("c", "x", 700), hot("d", "y", 600)];
    expect(mostWanted(list, 2, 9, now).map((v) => v.id)).toEqual(["a", "b", "d"]);
  });
  it("runs in a room only what is open everywhere", () => {
    const demand: Demand = { syncedAt: new Date(now).toISOString(), films: [], trailers: [], live: [], episodes: [hot("1", "dangal-tv", 9), hot("2", "sony-sab", 8), hot("3", "zee-tv", 7), hot("4", "zee-tv", 6, undefined, { not: ["US"] }), hot("5", "kanal-d", 5)] };
    expect(hotRoom(demand, "new-series-india").map((v) => v.id)).toEqual(["1", "2", "3"]);
    expect(openHotRooms(demand).map((r) => r.slug)).toEqual(["new-series-india"]);
    // The most wanted starts when the list is made.
    expect(programme(hotRoom(demand, "new-series-india"), now + 5000, 1, now)[0]).toMatchObject({ film: { id: "1" }, from: now });
  });
  it("can tell every owner by one name", () => {
    const slugs = [...MAKERS, ...SERIES_MAKERS].map((m) => m.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
