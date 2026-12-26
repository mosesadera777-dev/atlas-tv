import type { Channel } from "./channel-rules.ts";
import { getKind, isKind } from "./kinds.ts";

export interface Filters {
  query: string;
  country: string;
  kind: string;
  language: string;
}
export const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Names that begin with what was typed come first, then names with a word that does, then the rest. */
export function findChannels(all: Channel[], { query, country, kind, language }: Filters): Channel[] {
  const wanted = getKind(kind);
  const list = all.filter(
    (c) => (!country || c.country === country) && (!wanted || isKind(c, wanted)) && (!language || c.languages?.includes(language))
  );
  const q = fold(query.trim());
  if (!q) return list;
  const rank = (name: string) => (name.startsWith(q) ? 0 : name.includes(` ${q}`) ? 1 : name.includes(q) ? 2 : 3);
  return list
    .map((c) => ({ c, at: rank(fold(c.name)) }))
    .filter((r) => r.at < 3)
    .sort((a, b) => a.at - b.at)
    .map((r) => r.c);
}
