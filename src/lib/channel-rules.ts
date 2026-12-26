/**
 * Decides which streams of the open iptv-org directory may be listed.
 *
 * The directory mixes broadcasters' own streams with copies that other people
 * put up. Only a stream that comes from the broadcaster's own domain is taken:
 * the address must belong to the same domain as the channel's website.
 */
export interface Channel {
  id: string;
  name: string;
  country: string;
  categories: string[];
  url: string;
  site: string;
}
export interface Row {
  id: string;
  name: string;
  country: string;
  categories: string;
  is_nsfw: string;
  closed: string;
  website: string;
}

const SECOND_LEVEL = new Set(["ac", "co", "com", "edu", "gob", "gov", "go", "ne", "net", "or", "org", "tv"]);
/** "live.kbc.co.ke" becomes "kbc.co.ke" */
export function ownDomain(url: string): string | null {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  const parts = host.split(".");
  if (parts.length < 2 || /^\d+$/.test(parts.at(-1)!)) return null;
  const short = parts.at(-1)!.length === 2 && SECOND_LEVEL.has(parts.at(-2)!);
  return parts.length < (short ? 3 : 2) ? null : parts.slice(short ? -3 : -2).join(".");
}

/** Channels made of licensed films and series, or of nothing but selling. */
const LEFT_OUT = new Set(["movies", "series", "shop", "xxx", "classic"]);

/** Reads one .m3u file of the directory. */
export function readPlaylist(text: string, rows: Map<string, Row>, blocked: Set<string>): Channel[] {
  const lines = text.split(/\r?\n/);
  const found: Channel[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith("#EXTINF")) continue;
    const url = (lines[i + 1] ?? "").trim(); // an option line here means that the stream wants a disguise
    if (!url.startsWith("https://") || !/\.m3u8(\?|$)/.test(url)) continue;
    if (/\[(Geo-blocked|Not 24\/7)\]|user-agent|referrer/i.test(lines[i])) continue;
    const row = rows.get(/tvg-id="([^"@]+)/.exec(lines[i])?.[1] ?? "");
    if (!row || row.is_nsfw === "TRUE" || row.closed || blocked.has(row.id)) continue;
    const categories = row.categories ? row.categories.split(";") : [];
    if (categories.some((c) => LEFT_OUT.has(c)) || /\bNBA\b|promo|demo/i.test(`${row.name} ${url}`)) continue;
    const domain = ownDomain(url);
    if (!domain || domain !== ownDomain(row.website)) continue;
    found.push({ id: row.id, name: row.name, country: row.country === "UK" ? "GB" : row.country, categories, url, site: row.website });
  }
  return found;
}

/** Quoted fields may hold commas, quotes and line breaks. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [[]];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') field += text[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === "," || c === "\n") {
      rows.at(-1)!.push(field);
      field = "";
      if (c === "\n") rows.push([]);
    } else if (c !== "\r") field += c;
  }
  if (field || rows.at(-1)!.length) rows.at(-1)!.push(field);
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
