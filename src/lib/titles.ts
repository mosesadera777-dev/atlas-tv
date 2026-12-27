/**
 * Films and series as the pages show them, whichever source they come from. The Worker translates (worker/titles.ts).
 * "movie", "tv" and "person" are from TMDB; "show" and "actor" from TVmaze, which needs no key but knows no films.
 */
export type TitleKind = "movie" | "tv" | "show";
export type PersonKind = "person" | "actor";
export type Source = "tmdb" | "tvmaze";

export interface TitleCard {
  kind: TitleKind;
  id: number;
  title: string;
  /** YYYY-MM-DD, of the first showing. */
  date?: string;
  /** 0 to 10, by the users of the source. */
  rating?: number;
  poster?: string;
  genres: string[];
}
export interface PersonCard {
  kind: PersonKind;
  id: number;
  name: string;
  photo?: string;
  /** What they are known for. */
  known?: string;
}
export interface Row {
  id: "trending" | "theaters" | "today" | "upcoming";
  list: TitleCard[];
}
export interface Rows {
  source: Source;
  rows: Row[];
}
export interface Genres {
  movie: { id: number; name: string }[];
  tv: { id: number; name: string }[];
}
export interface Found {
  source: Source;
  titles: TitleCard[];
  people: PersonCard[];
  /** Whether there is another page. */
  more: boolean;
}
export interface Season {
  /** What to ask the episodes with. */
  id: number;
  number: number;
  name: string;
  episodes?: number;
  date?: string;
}
export interface Episode {
  number?: number;
  name: string;
  date?: string;
  minutes?: number;
  rating?: number;
  still?: string;
  about?: string;
}
export interface Where {
  /** The country that this is for. */
  country: string;
  free: string[];
  subscription: string[];
  rent: string[];
}
export interface TitleDetail extends TitleCard {
  about?: string;
  tagline?: string;
  minutes?: number;
  backdrop?: string;
  status?: string;
  /** Channel or service that made it, for series. */
  on?: string;
  /** Official YouTube trailers, the best one first. */
  trailers: { id: string; name: string }[];
  cast: { name: string; as?: string; photo?: string }[];
  similar: TitleCard[];
  seasons: Season[];
  where?: Where;
}

export const SORTS = ["popular", "newest", "rating", "a-z"] as const;
export type Sort = (typeof SORTS)[number];

export const isShow = (kind: TitleKind) => kind !== "movie";
export const titleHref = (t: Pick<TitleCard, "kind" | "id">) => `/title?${t.kind}=${t.id}`;
export const yearOf = (t: Pick<TitleCard, "date">) => t.date?.slice(0, 4);

const TMDB = "https://image.tmdb.org/t/p";
const MAZE = "https://static.tvmaze.com/uploads/images";
/** TMDB names a picture "/abc.jpg", TVmaze "652/1630933.jpg". */
export function pictureUrl(name: string, size: "small" | "poster" | "still" | "wide" | "original"): string {
  if (!name.startsWith("/")) return `${MAZE}/${{ small: "medium_portrait", poster: "medium_portrait", still: "medium_landscape", wide: "original_untouched", original: "original_untouched" }[size]}/${name}`;
  return `${TMDB}/${{ small: "w185", poster: "w500", still: "w300", wide: "w1280", original: "original" }[size]}${name}`;
}
/** Phones get a smaller backdrop. Large screens get the original. */
export const backdropSet = (name: string) => (name.startsWith("/") ? `${TMDB}/w780${name} 780w, ${TMDB}/w1280${name} 1280w, ${TMDB}/original${name} 3840w` : undefined);
