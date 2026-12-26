/** Words that many channels have in their name, so they prove nothing. */
const COMMON = new Set("tv television televisao televizija televizyon channel canal kanal radio fm am hd live news network the de la el al of and official international".split(" "));
const words = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/**
 * Whether what is on YouTube goes by the name of this channel. A broadcaster's website may link to another channel of
 * the same house, or to its parent company: that one is not listed under the wrong name.
 */
export function sameChannel(names: string[], onYouTube: string): boolean {
  const there = words(onYouTube);
  const joined = there.join("");
  return names.some((name) => {
    const all = words(name);
    const own = all.filter((w) => !COMMON.has(w) && !COMMON.has(w.replace(/tv$/, "")));
    if (own.length === 0) return all.length > 0 && joined.includes(all.join(""));
    if (own.join("").length >= 4 && joined.includes(own.join(""))) return true;
    return own.every((w) => there.includes(w) || there.includes(`${w}tv`));
  });
}
