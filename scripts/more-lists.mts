/**
 * Other open lists of free television, kept by people who collect what broadcasters themselves put on the internet.
 * They only suggest addresses: the same proof is asked of them as of the big directory. See src/lib/channel-rules.ts.
 */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fromRow, isListable, type Channel, type Row } from "../src/lib/channel-rules.ts";
import { COUNTRIES } from "../src/data/countries.ts";

/** Repository, branch, files, and the country where the list is about one. */
export const MORE_LISTS = [
  { repo: "Free-TV/IPTV", branch: "master", files: /^playlist\.m3u8$/ },
  { repo: "LaQuay/TDTChannels", branch: "master", files: /^TELEVISION\.md$/, country: "ES" },
  { repo: "LITUATUI/M3UPT", branch: "main", files: /^M3U\/M3UPT\.m3u$/, country: "PT" },
  { repo: "jnk22/kodinerds-iptv", branch: "master", files: /^iptv\/clean\/clean_tv\.m3u$/, country: "DE" },
  { repo: "Tundrak/IPTV-Italia", branch: "main", files: /^iptvita(plus)?\.m3u$/, country: "IT" },
] as const;

export interface Suggestion {
  name: string;
  url: string;
  /** ID in the big directory, when the list gives one. */
  id: string;
  country?: string;
}
const byName = new Map(COUNTRIES.map((c) => [c.name.toLowerCase(), c.code]));
const NAMES: Record<string, string> = { uk: "GB", usa: "US", "czech republic": "CZ", turkey: "TR", korea: "KR", macau: "MO" };

/** The usual .m3u, with the country in "group-title" if the list is international. */
export function fromM3u(text: string, country?: string): Suggestion[] {
  const lines = text.split(/\r?\n/);
  return lines.flatMap((line, i) => {
    if (!line.startsWith("#EXTINF")) return [];
    const url = (lines[i + 1] ?? "").trim();
    const group = (/group-title="([^"]*)"/.exec(line)?.[1] ?? "").toLowerCase();
    return [{ name: line.slice(line.lastIndexOf(",") + 1).trim(), url, id: /tvg-id="([^"@]*)/.exec(line)?.[1] ?? "", country: NAMES[group] ?? byName.get(group) ?? country }];
  });
}
/** A table with the name in the first column and links in the second. */
export const fromTable = (text: string, country?: string): Suggestion[] =>
  text.split(/\r?\n/).flatMap((line) => {
    const [, name, links] = /^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/.exec(line) ?? [];
    return name && links ? [...links.matchAll(/\]\((https?:\/\/[^)\s]+\.m3u8[^)\s]*)\)/g)].map(([, url]) => ({ name, url, id: "", country })) : [];
  });

/** Small differences in how a name is written: marks for quality, spaces, accents. */
export const plainName = (name: string) =>
  name
    .replace(/[Ⓐ-ⓩ]/g, "")
    .replace(/[[(][^\])]*[\])]/g, " ")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\b(f?u?hd|sd|4k|uhd|hevc|1080p|720p|tv)\b/g, "")
    .replace(/[^\p{L}\p{N}+]+/gu, "");

/** Suggestions as entries of channels that the directory knows. A name that fits two channels of a country is passed over. */
export function toEntries(list: Suggestion[], rows: Map<string, Row>, blocked: Set<string>): Channel[] {
  const named = new Map<string, Set<string>>();
  for (const row of rows.values())
    for (const name of [row.name, ...(row.alt_names ?? "").split(";")]) {
      const key = `${fromRow(row).country} ${plainName(name)}`;
      if (plainName(name)) named.set(key, (named.get(key) ?? new Set()).add(row.id));
    }
  return list.flatMap((s) => {
    const url = s.url.replace(/^http:\/\//, "https://");
    if (!url.startsWith("https://") || !/\.m3u8(\?|$)/.test(url)) return [];
    const same = s.country ? named.get(`${s.country} ${plainName(s.name)}`) : undefined;
    const row = rows.get(s.id) ?? (same?.size === 1 ? rows.get([...same][0]) : undefined);
    return row && isListable(row, blocked) ? [{ ...fromRow(row), url }] : [];
  });
}

/** `folder` holds the unpacked archives. */
export async function readMoreLists(folder: string, rows: Map<string, Row>, blocked: Set<string>): Promise<Channel[]> {
  const all: Suggestion[] = [];
  for (const { repo, branch, files, ...about } of MORE_LISTS) {
    const root = join(folder, `${repo.split("/")[1]}-${branch}`);
    const country = "country" in about ? about.country : undefined;
    for (const path of await readdir(root, { recursive: true }).catch(() => []))
      if (files.test(path)) {
        const text = await readFile(join(root, path), "utf8");
        all.push(...(path.endsWith(".md") ? fromTable(text, country) : fromM3u(text, country)));
      }
  }
  return toEntries(all, rows, blocked);
}
