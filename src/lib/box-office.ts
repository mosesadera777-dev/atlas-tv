import type { ServiceId } from "./streaming.ts";

export interface Ticket {
  title: string;
  /** First shown to the public, YYYY-MM-DD. */
  date: string;
  /** Only the year is certain. */
  vague?: true;
  /** How often its page on Wikipedia was opened in seven days. */
  reads: number;
  /** The article's name on English Wikipedia. */
  wiki: string;
  /** Trailer on YouTube, and the channel that posted it. */
  trailer?: string;
  from?: string;
  /** The video is not a trailer, but for example a look behind the scenes. */
  clip?: true;
  /** Number of its page at Netflix. */
  netflix?: string;
  /** Only in `streams`: which services show it, and that it is a series. */
  on?: ServiceId[];
  series?: true;
}
/** A trailer that many people watch now, from KinoCheck. `tmdb` is the number of its film or series. */
export interface HotTrailer {
  id: string;
  kind: "movie" | "tv";
  tmdb: number;
  title: string;
  /** Posted, YYYY-MM-DD. */
  at: string;
}
/** A film in the list of the highest-grossing films of a year. */
export interface Earner {
  title: string;
  wiki: string;
  /** What it earned in the whole world, in dollars. */
  gross: number;
  tmdb?: number;
}
export interface BoxOffice {
  syncedAt: string;
  films: Ticket[];
  /** Films and series of the last year that belong to a streaming service. */
  streams?: Ticket[];
  hot?: HotTrailer[];
  year?: { year: number; films: Earner[] };
}
/** The ten films of the table "Highest-grossing films" in the article "2026 in film" on English Wikipedia. */
export function highestGrossing(wikitext: string): Earner[] {
  const section = wikitext.split(/^==+\s*Highest-grossing films\s*==+\s*$/im)[1] ?? "";
  const table = section.slice(section.indexOf("{|"), section.indexOf("\n|}"));
  return table.split("\n|-").flatMap((row) => {
    const [, wiki, shown] = /''\s*\[\[([^\]|]+)(?:\|([^\]]+))?\]\]\s*''/.exec(row) ?? [];
    const gross = Number(/\$\s*([\d,]{7,})/.exec(row)?.[1].replaceAll(",", ""));
    return wiki && gross ? [{ title: plainTitle(shown ?? wiki), wiki, gross }] : [];
  });
}
export const wikiUrl = (t: Pick<Ticket, "wiki">) => `https://en.wikipedia.org/wiki/${encodeURIComponent(t.wiki.replaceAll(" ", "_"))}`;
/** "King (2026 film)" becomes "King" */
export const plainTitle = (article: string) => article.replace(/ \([^)]*\b(film|(mini|web |TV )?series|TV special)\)$/, "");

const words = (s: string) => ` ${s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
/** Whether a trailer's title is about this film. A name of one word has to stand alone, or "King" would find "The King of Kings". */
export function isAbout(trailer: string, film: string): boolean {
  const name = words(film);
  const parts = trailer.split(/\s*[|–—]\s*|\s+-\s+|:\s+(?=official|final|new|teaser)/i).map((p) => words(p.replace(/\b(the )?(new |final |official |teaser |hindi |telugu |tamil |red band )*(trailer|teaser)\b.*$/i, "").replace(/\(\d{4}\)/, "")));
  return parts.includes(name) || (name.trim().split(" ").length >= 3 && words(trailer).includes(name));
}
