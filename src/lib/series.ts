import type { Listed } from "./library-types.ts";

export interface Episode {
  id: string;
  title: string;
  /** Number in the series, where the title says it. */
  n?: number;
  seconds: number;
}
export interface Series {
  slug: string;
  name: string;
  /** Slug in src/content/series-makers.ts */
  by: string;
  /** When the newest episode was posted, YYYY-MM-DD. */
  at: string;
  episodes: Episode[];
}

const AROUND = /\b(promo|teaser|trailer|ost|song|clip|scenes?|highlights?|recap|best of|moments?|behind the scenes|bts|interview|reaction|shorts?|fragman|avance|resumen|making of|preview|sneak peek|compilation|marathon|mashup|review|live ?stream|last episode discussion)\b|تیزر|ٹیزر/i;
const NUMBER = /(?:\b(?:episode|episodio|épisode|ep|epi|eps|e|cap[ií]tulo|cap|bölüm)|الحلقة|第|серия|#)\s*[.:#-]?\s*(\d{1,4})\b|\b(\d{1,4})\s*\.?\s*(?:bölüm|серия|화|集|회)/iu;
export function episodeNumber(title: string): number | undefined {
  const found = NUMBER.exec(title);
  const n = Number(found?.[1] ?? found?.[2]);
  return n > 0 ? n : undefined;
}
const open = (v: Listed) => !v.allowed && !v.blocked?.length;

/** Whether a playlist is one series with whole episodes; gives those that may be shown everywhere, in order. */
export function toEpisodes(videos: Listed[], loose: boolean): Episode[] | null {
  const shortest = loose ? 240 : 900;
  const whole = videos.filter((v) => v.seconds >= shortest && v.seconds <= 3 * 3600 && !AROUND.test(v.title));
  if (whole.length < 3 || whole.length < videos.length * 0.6) return null;
  const list = whole.filter(open).map((v): Episode => ({ id: v.id, title: v.title.trim(), n: episodeNumber(v.title), seconds: v.seconds }));
  const numbered = list.filter((e) => e.n !== undefined);
  if (list.length < 3 || (!loose && numbered.length < list.length * 0.7)) return null;
  if (numbered.length < list.length * 0.7) return list.map((e) => ({ ...e, n: undefined }));
  // Put up twice, for instance once with subtitles: the first one counts.
  const seen = new Set<number>();
  const once = numbered.filter((e) => !seen.has(e.n!) && seen.add(e.n!)).sort((a, b) => a.n! - b.n!);
  // Many videos under few numbers are several series, or seasons, in one list. Then the owner's order is best.
  return once.length < numbered.length * 0.8 ? list.map((e) => ({ ...e, n: undefined })) : once.length >= 3 ? once : null;
}

const FLUFF = /\b(all|full|latest|new|complete|official|hd|4k|playlist|episodes?|drama serial|serial|web series|tv series|tv show|series|drama|starring .*|eng(lish)? sub(titles?|bed)?|with|subtitles?|capítulos?|completos?|tüm bölümler|bölümler(i)?|all seasons?)\b/gi;
/** "Kabli Pulao [Eng Sub] - All Episodes | HD" becomes "Kabli Pulao" */
export function seriesName(title: string): string {
  const first = title.replace(/[[(【「][^\])】」]*[\])】」]/g, " ").split(/\s*[|｜]\s*/).find((p) => p.replace(FLUFF, "").replace(/[^\p{L}\p{N}]/gu, "").length > 1) ?? title;
  const clean = first.replace(FLUFF, " ").replace(/\s+/g, " ").replace(/^[\s\-–—:,.]+|[\s\-–—:,.]+$/g, "");
  return clean || title;
}
export const slugOf = (name: string) =>
  name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ı/g, "i").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
/** Lists of everything, of songs or of the news are no series. */
export const NO_SERIES = /\b(best|top|songs?|ost|music|news|trailers?|promos?|teasers?|shorts?|clips?|highlights?|moments|scenes|live|behind|interviews?|movies?|telefilms?|films?|vlogs?|mix|compilations?|specials?|transmission|ramadan|upcoming|coming soon|podcast|ads?|games?|toys?)\b/i;
