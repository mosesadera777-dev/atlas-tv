import featured from "@/content/featured.json";
import type { Channel } from "@/lib/channel-rules";
import { KINDS, isKind, type Kind } from "@/lib/kinds";
import { plays } from "@/lib/main-stations";
import { CHANNELS, TV_COUNTRIES, channelsOf } from "@/lib/tv";

const names = new Intl.DisplayNames(["en"], { type: "language" });
const spoken = Map.groupBy(CHANNELS.flatMap((c) => c.languages ?? []), (l) => l);
/** Languages with at least two channels, by name. */
const LANGUAGES = [...spoken]
  .filter(([, list]) => list.length > 1)
  .map(([code]) => ({ code, name: names.of(code) ?? code }))
  .filter((l) => l.name !== l.code)
  .sort((a, b) => a.name.localeCompare(b.name));

export const channelsOfKind = (kind: Kind): Channel[] => CHANNELS.filter((c) => isKind(c, kind));
export const LIVE_KINDS = KINDS.filter((k) => channelsOfKind(k).length > 0);
export const CHOICES = {
  countries: TV_COUNTRIES.map((c) => c.code),
  kinds: LIVE_KINDS.map(({ slug, name }) => ({ slug, name })),
  languages: LANGUAGES,
};
/** Countries by how many channels anybody can watch, for the row above the list. */
export const TOP_COUNTRIES = TV_COUNTRIES.map(({ code }) => ({ code, open: channelsOf(code).filter((c) => plays(c)).length }))
  .sort((a, b) => b.open - a.open)
  .map((c) => c.code);
/** What people see first: channels known across borders, picked by hand, then one from each country. */
export const FEATURED: Channel[] = (() => {
  const picks = (featured as string[]).flatMap((id) => CHANNELS.find((c) => c.id === id && !c.doubt && !c.home) ?? []);
  const seen = new Set(picks.map((c) => c.country));
  return [...picks, ...TV_COUNTRIES.filter((c) => !seen.has(c.code)).flatMap((c) => channelsOf(c.code).slice(0, 1).filter((x) => plays(x)))];
})();
