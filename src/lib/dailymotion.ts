import { archivePicture, onArchive } from "./archive.ts";

/**
 * Dailymotion shows a video on another site only through a player that the site's owner made in Dailymotion Studio.
 * Its ID goes here. As long as there is none, the series from Dailymotion are not on the site.
 */
export const DAILYMOTION_PLAYER: string = "";

/** YouTube's IDs have eleven characters, Dailymotion's are shorter. */
export const onDailymotion = (id: string) => id.length < 11;
export const playerUrl = (id: string) => `https://geo.dailymotion.com/player/${DAILYMOTION_PLAYER}.html?video=${id}`;
export const pictureOf = (id: string, small = false) =>
  onArchive(id) ? archivePicture(id) : onDailymotion(id) ? `https://www.dailymotion.com/thumbnail/video/${id}` : `https://i.ytimg.com/vi/${id}/${small ? "default" : "mqdefault"}.jpg`;

/** ["allow"] is everywhere, ["deny", "gb"] all but Britain, ["allow", "fr"] only France. */
export function borders(rule: string[]): { not?: string[]; only?: string[] } {
  const [what, ...codes] = rule;
  if (codes.length === 0) return {};
  const list = codes.map((c) => c.toUpperCase()).sort();
  return what === "deny" ? { not: list } : { only: list };
}
