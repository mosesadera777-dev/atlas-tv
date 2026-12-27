/** A film or trailer that its owner put on YouTube. */
export interface Film {
  id: string;
  title: string;
  /** Slug in src/content/film-makers.ts */
  by: string;
  seconds: number;
  /** When it was posted, YYYY-MM-DD. */
  at: string;
  /** How often it was watched on YouTube, when the list was made. Only for whole films. */
  views?: number;
}
export interface Showing {
  film: Film;
  /** Milliseconds since 1970. */
  from: number;
  to: number;
}

/** Between two films, so that a slow start does not cut the end. */
export const PAUSE = 10;

/**
 * What a cinema room shows, from now on. The films run one after the other, for ever, and the clock alone says how far
 * we are, counted from `start`. So everybody who opens the room sees the same scene, without any server keeping count.
 */
export function programme(films: Film[], now: number, length = 6, start = 0): Showing[] {
  if (films.length === 0) return [];
  const round = films.reduce((n, f) => n + f.seconds + PAUSE, 0) * 1000;
  let from = start + Math.floor((now - start) / round) * round;
  let i = 0;
  const last = (f: Film) => (f.seconds + PAUSE) * 1000;
  while (from + last(films[i]) <= now) from += last(films[i++]);
  const shown: Showing[] = [];
  for (; shown.length < length; i = (i + 1) % films.length) {
    shown.push({ film: films[i], from, to: from + last(films[i]) });
    from += last(films[i]);
  }
  return shown;
}

/** Mixes the films, always in the same way, so that one owner's films do not all come in a row. */
export function mixed(films: Film[]): Film[] {
  const queues = [...Map.groupBy(films, (f) => f.by).values()].sort((a, b) => b.length - a.length);
  return queues
    .flatMap((q) => q.map((film, i) => ({ film, place: (i + 0.5) / q.length })))
    .sort((a, b) => a.place - b.place || a.film.id.localeCompare(b.film.id))
    .map((x) => x.film);
}

const NOISE = /\b((latest|new|full|hindi|dubbed|south|nigerian|nollywood|yoruba|official|free|complete|superhit|blockbuster|english|drama|action|romantic|thriller|horror|western|crime|comedy|family|indian|film|movies?|hd|4k|uhd|ultra|utlra|20\d\d)\s*)+$/i;
const EMPTY = /^(full (hd )?movie|film completo|pel[ií]cula completa|full film|full documentary|hd|4k|new|dust|alter|omeleto)( \(?(hd|4k)\)?)?$/i;
/** The name of the film without the shouting around it: "GOLMAAL RETURNS | Full Movie (HD) | Ajay Devgn" */
export function shortTitle(title: string): string {
  const parts = title
    .replace(/[([]\s*(4k|hd|full hd|uhd|4k uhd|4k u[lt]+ra hd)\s*[)\]]/gi, " ")
    .split(/\s*\|+\s*/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p && !EMPTY.test(p) && p.replace(NOISE, "").trim() !== "");
  const first = parts[0] ?? title;
  // Producers often end with "- Latest 2026 Nigerian Full Movie".
  const cut = first.replace(/\bfull (hindi |action |crime |western )*(movie|film)\b.*$/i, "").replace(/(\s[-–,]\s*|,\s*)[^-–,]*$/, (tail) => (NOISE.test(tail.replace(/^[\s,–-]+/, "")) && tail.replace(NOISE, "").replace(/[\s,–-]/g, "") === "" ? "" : tail));
  return cut.replace(/\blatest (yoruba|nigerian) movie\b.*$/i, "").replace(/[\s,–-]+$/, "").trim() || first;
}

/** "1 h 42 min" */
export function runs(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`;
}

/** What people call a trailer, and not a reaction to one or a film's "making of". */
export const isTrailer = (title: string) =>
  /\b(trailer|teaser|tr[aá]iler|bande[- ]annonce|fragman)\b/i.test(title) && !/\b(reaction|review|breakdown|explained|shorts?|behind the scenes|game|gameplay|making of|launch(es)? (event|trailer)|launches|press meet|song|kingdom hearts|fortnite|marvel rivals|galactic racer|announcement trailer|reveal trailer|update trailer|showcase|tomorrow|tga|xbox|playstation|creators react)\b/i.test(title);

const NOT_A_FILM = /\b(trailers?|teasers?|jukebox|songs?|scenes?|compilation|episodes?|ep\.? ?\d+|s\d+ ?e\d+|season|serial|marathon|back to back|collection|podcast|interview|live ?stream|q&a|panel|lecture|making of|behind the scenes|best of|master ?class|conversation|retrospective|concluding|top \d+|recap|full series|web series|concert|soundtrack|double feature|movies? marathon|\d+ (full |hit )?movies|\d+ in 1)\b|\bpart[ -]?(\d|one|two|three)\b|🔴|코멘터리/i;
/** One whole film: long enough, and not a series, a row of songs or several films in one. */
export function isFilm(title: string, seconds: number, shows: "films" | "shorts"): boolean {
  if (NOT_A_FILM.test(title)) return false;
  return shows === "films" ? seconds >= 3600 && seconds <= 4 * 3600 : seconds >= 240 && seconds <= 3000;
}

/** A film owner that broadcasts around the clock. */
export interface LiveFilm {
  id: string;
  title: string;
  by: string;
}

/** The most watched first, but two of each owner in every round, so that one busy channel does not fill the page. */
export function mostWatched(films: Film[]): Film[] {
  const seen = new Map<string, number>();
  return films
    .toSorted((a, b) => (b.views ?? 0) - (a.views ?? 0) || b.at.localeCompare(a.at) || a.id.localeCompare(b.id))
    .map((film) => {
      const n = seen.get(film.by) ?? 0;
      seen.set(film.by, n + 1);
      return { film, round: Math.floor(n / 2) };
    })
    .sort((a, b) => a.round - b.round)
    .map((x) => x.film);
}
