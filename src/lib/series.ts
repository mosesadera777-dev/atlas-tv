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
  /** Country codes: closed there, or open only there. */
  not?: string[];
  only?: string[];
}

/** Trailers, clips and talk around a series, in the languages of its owners. */
const AROUND_TOO = /fragman|bande[- ]annonce|선공개|예고|하이라이트|برومو|إعلان|coming up next|starting on|tomorrow|抢先看|\bpart \d/i;
export const isAround = (title: string) => AROUND.test(title) || AROUND_TOO.test(title);
const AROUND = /\b(promo|teaser|trailer|ost|song|clip|scenes?|highlights?|recap|best of|moments?|behind the scenes|bts|interview|reaction|shorts?|fragman|avance|resumen|making of|preview|sneak peek|compilation|marathon|mashup|review|live ?stream|last episode discussion)\b|تیزر|ٹیزر/i;
const NUMBER = /(?:\b(?:episode|episodio|épisode|ep|epi|eps|e|cap[ií]tulo|cap|bölüm)|الحلقة|第|серия|#)\s*[.:#-]?\s*(\d{1,4})\b|\b(\d{1,4})\s*\.?\s*(?:bölüm|серия|화|集|회)/iu;
export function episodeNumber(title: string): number | undefined {
  const found = NUMBER.exec(title);
  const n = Number(found?.[1] ?? found?.[2]);
  return n > 0 ? n : undefined;
}
/** YouTube shows these only to people who pay the channel. */
const MEMBERS = /\bkiwi only\b|^\s*vip\s*《|\bmembers?[- ]only\b/i;
/** Too many countries shut out, and hardly anybody could watch. */
const open = (v: Listed) => (v.blocked?.length ?? 0) <= 60 && (!v.allowed || v.allowed.length >= 100);

/** Whether a playlist is one series with whole episodes; gives them in order. */
export function toEpisodes(videos: Listed[], loose: boolean): Episode[] | null {
  const shortest = loose ? 240 : 900;
  const whole = videos.filter((v) => !MEMBERS.test(v.title) && v.seconds >= shortest && v.seconds <= 3 * 3600 && !isAround(v.title));
  const list = whole.filter(open).map((v): Episode => ({ id: v.id, title: v.title.trim(), n: episodeNumber(v.title), seconds: v.seconds }));
  const numbered = list.filter((e) => e.n !== undefined);
  // Promos between the episodes do no harm if the episodes are numbered.
  if (whole.length < videos.length * (numbered.length >= 5 ? 0.15 : 0.6)) return null;
  if (list.length < 3 || (!loose && numbered.length < list.length * 0.7)) return null;
  if (numbered.length < list.length * 0.7) return list.map((e) => ({ ...e, n: undefined }));
  // Put up twice, for instance once with subtitles: the first one counts.
  const seen = new Set<number>();
  const once = numbered.filter((e) => !seen.has(e.n!) && seen.add(e.n!)).sort((a, b) => a.n! - b.n!);
  // Many videos under few numbers are several seasons in one list. Then the owner's order is best.
  return once.length < numbered.length * 0.4 ? list.map((e) => ({ ...e, n: undefined })) : once.length >= 3 ? once : null;
}
/** Where at least a tenth of the episodes are closed. */
export function closedIn(videos: Listed[], episodes: Episode[]): Pick<Series, "not" | "only"> {
  const ids = new Set(episodes.map((e) => e.id));
  const mine = videos.filter((v) => ids.has(v.id));
  const often = (lists: string[][], least: number) => [...Map.groupBy(lists.flat(), (c) => c)].filter(([, l]) => l.length >= least).map(([c]) => c).sort();
  const not = often(mine.map((v) => v.blocked ?? []), Math.max(1, mine.length * 0.1));
  const limited = mine.filter((v) => v.allowed).map((v) => v.allowed!);
  return { ...(not.length > 0 && { not }), ...(limited.length >= mine.length * 0.1 && limited.length > 0 && { only: often(limited, limited.length * 0.9) }) };
}
export const isClosed = (s: Pick<Series, "not" | "only">, country: string) => country !== "" && (!!s.not?.includes(country) || (!!s.only && !s.only.includes(country)));

const FLUFF = /\b(all|full|latest|new|complete|official|hd|4k|playlist|episodes?|drama serial|serial|web series|tv series|tv show|drama|starring .*|eng(lish)? sub(titles?|bed)?|with|subtitles?|capítulos?|completos?|tüm bölümler|bölümler(i)?|all seasons?)\b/gi;
/** "Kabli Pulao [Eng Sub] - All Episodes | HD" becomes "Kabli Pulao" */
export function seriesName(title: string): string {
  const first = title.replace(/[[(【「][^\])】」]*[\])】」]/g, " ").split(/\s*[|｜]\s*/).find((p) => p.replace(FLUFF, "").replace(/[^\p{L}\p{N}]/gu, "").length > 1) ?? title;
  const clean = first.replace(FLUFF, " ").replace(/\s+/g, " ").replace(/^[\s\-–—:,.]+|[\s\-–—:,.]+$/g, "");
  return clean || title;
}
/** Without the pictures and marks that owners put around the names of their playlists. */
export const plainName = (name: string) => name.replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D♥♡♫*#]/gu, " ").replace(/\s+/g, " ").replace(/^[\s\-–—:,.!]+|[\s\-–—:,.]+$/g, "") || name;
/** "Season 22" says nothing without the name of the show, which is then the name of the channel. */
export const fullName = (name: string, maker: string) => (/^(season|series|saison|temporada|staffel|sezon)?\s*\d+$/i.test(name) ? `${maker}: ${name}` : name);
export const slugOf = (name: string) =>
  name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ı/g, "i").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
/** Lists of everything, of songs or of the news are no series. */
export const NO_SERIES = /\b(best|top|songs?|ost|music|news|trailers?|promos?|teasers?|by parts|exclusives?|collections?|halloween|christmas|sahneler|fragman\w*|basında|avances?|shorts?|clips?|highlights?|moments|scenes|live|videos|comic relief|behind|interviews?|movies?|telefilms?|films?|vlogs?|mix|compilations?|specials?|transmission|ramadan|upcoming|coming soon|podcast|ads?|games?|toys?)\b/i;
