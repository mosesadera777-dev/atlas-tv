/** YouTube's IDs have eleven characters, Dailymotion's are shorter. */
export const onDailymotion = (id: string) => id.length < 11;
export const playerUrl = (id: string) => `https://geo.dailymotion.com/player.html?video=${id}`;
export const pictureOf = (id: string, small = false) =>
  onDailymotion(id) ? `https://www.dailymotion.com/thumbnail/video/${id}` : `https://i.ytimg.com/vi/${id}/${small ? "default" : "mqdefault"}.jpg`;

/** ["allow"] is everywhere, ["deny", "gb"] all but Britain, ["allow", "fr"] only France. */
export function borders(rule: string[]): { not?: string[]; only?: string[] } {
  const [what, ...codes] = rule;
  if (codes.length === 0) return {};
  const list = codes.map((c) => c.toUpperCase()).sort();
  return what === "deny" ? { not: list } : { only: list };
}
