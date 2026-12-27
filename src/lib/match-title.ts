import { shortTitle } from "./cinema.ts";

/** A title from the big lists that may be one of our films. */
export interface Candidate {
  id: number;
  title: string;
  date?: string;
  minutes?: number;
  cast: string[];
  on?: string;
  poster?: boolean;
}
const words = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
/** What our owners write around a name, and which is a film of its own somewhere. */
const NO_NAME = /^((dust|alter|omeleto|old|new|movies?|films?|full|free|drama|action|comedy|horror|thriller|romance|crime|western|documentary|hindi|classic|short|sci fi|award winning|hd|4k)( |$))+$/;
/** The names a video may mean: "THE CODER | Omeleto" is "the coder", "촌놈 (1961) / Country Bumpkin (1961)" has two. */
export function namesOf(title: string): string[] {
  const parts = [shortTitle(title), ...title.split(/\s*[|/]\s*|\s+[-–—]\s+/).slice(0, 3)].map((p) =>
    words(p.replace(/[([]\s*(19|20)\d\d\s*[)\]].*$/, "").replace(/\(.*?\)/g, " ").replace(/\b(full (hindi )?(movie|film)|starring)\b.*$/i, ""))
  );
  return [...new Set(parts)].filter((n) => n.length > 1 && !NO_NAME.test(n)).slice(0, 4);
}
/** "Taskmaster: Season 22" is season 22 of "Taskmaster". */
export function seriesName(name: string): { name: string; season?: number } {
  const [, before, season] = /^(.+?)[\s:,-]+(?:season|series|staffel|sezon)\s+(\d{1,2})$/i.exec(name) ?? [];
  return before ? { name: before, season: Number(season) } : { name };
}

/** `guessed` is a year that only comes from the day the film was put up. It can speak against a candidate, but not for it.
 * The candidate that is this film, or none. The names are the same already; one more thing has to agree, and nothing may contradict. */
export function fits(film: { title: string; minutes: number; year?: number; guessed?: boolean; posted?: string }, list: Candidate[]): (Candidate & { why: string }) | undefined {
  const text = ` ${words(film.title)} `;
  const good = list.flatMap((c) => {
    const actors = c.cast.map(words).filter((a) => a.includes(" ") && text.includes(` ${a} `)).length;
    const apart = film.year && c.date ? Math.abs(film.year - Number(c.date.slice(0, 4))) : undefined;
    const longer = c.minutes ? Math.abs(c.minutes - film.minutes) : undefined;
    const exact = longer !== undefined && longer <= 3;
    // Festivals and shops give different years.
    if (apart !== undefined && apart > (exact ? 2 : 1) && actors < 2) return [];
    if (longer !== undefined && longer > Math.max(12, film.minutes / 4)) return [];
    // Nobody shows a film before it is out.
    if (film.posted && c.date && c.date.length === 10 && Date.parse(c.date) - Date.parse(film.posted) > 60 * 86_400_000) return [];
    const long = words(c.title).includes(" ");
    if (!actors && !(apart !== undefined && apart <= 1 && !film.guessed) && !(exact && (long || longer! <= 1))) return [];
    return [{ ...c, score: actors * 10 + (apart === undefined ? 0 : 5 - apart) + (longer === undefined ? 0 : 5 - longer / 3), why: `${actors} actors, ${apart ?? "?"} years, ${longer?.toFixed(0) ?? "?"} min apart` }];
  });
  good.sort((a, b) => b.score - a.score);
  const [first, second] = good;
  // Two that fit equally well: better none.
  if (!first || (second && first.score - second.score < 1)) return undefined;
  return first;
}
