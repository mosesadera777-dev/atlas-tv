/** One show with new episodes on one day, from TVmaze. */
export interface NewEpisode {
  /** The show's page at TVmaze, without the address in front. */
  id: number;
  show: string;
  /** Where it is shown: a streaming service or a channel. */
  on: string;
  /** Country code, or nothing for services that work across borders. */
  country?: string;
  day: string;
  season?: number;
  /** First and last episode of that day. */
  first?: number;
  last?: number;
  language?: string;
  genres: string[];
  image?: string;
  /** The show's own page at the channel or service. */
  site?: string;
  /** The day of its very first episode. */
  since?: string;
  /** 0 to 10, by the users of TVmaze. */
  rating?: number;
  /** 0 to 100, how much people at TVmaze follow it. */
  weight: number;
}
export interface Guide {
  syncedAt: string;
  episodes: NewEpisode[];
}
/** "Season 2, episodes 3 to 5" */
export function which(e: Pick<NewEpisode, "season" | "first" | "last">): string {
  if (!e.first) return "Special";
  // Daily shows count their seasons by year.
  const season = e.season && e.season < 1000 ? `Season ${e.season}, ` : "";
  const text = `${season}episode${e.last !== e.first ? `s ${e.first} to ${e.last}` : ` ${e.first}`}`;
  return text[0].toUpperCase() + text.slice(1);
}
/** Starts something new. */
export const isPremiere = (e: Pick<NewEpisode, "first">) => e.first === 1;
