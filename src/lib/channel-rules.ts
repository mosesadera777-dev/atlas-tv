/**
 * Decides which streams of the open iptv-org directory may be listed.
 *
 * The directory mixes broadcasters' own streams with copies that other people
 * put up. Only a stream that provably comes from the broadcaster is taken: its
 * address is on the domain of the channel's website, on another domain of the
 * same owner, or at a delivery company under the broadcaster's own name.
 */
export interface Channel {
  id: string;
  name: string;
  country: string;
  categories: string[];
  url: string;
  site: string;
  /** Three-letter codes (ISO 639-3). */
  languages?: string[];
  /** Not on the air around the clock. */
  part?: true;
  /** The broadcaster closes it to other countries. */
  home?: true;
  /** Its server lets browsers play it, but not scripts read it. Then only the browser's own player will do. */
  native?: true;
  /** It showed no picture in our last test. See scripts/watch-channels.mts. */
  doubt?: true;
  /** On YouTube: the broadcast, and the channel it belongs to. `url` is empty then. */
  video?: string;
  tube?: string;
  /**
   * Its own YouTube channel (`tube`) has no live broadcast, but its programs. The newest play one after the other. With
   * a `url`, that comes first, and the programs are for everybody to whom it is closed, and for when it fails.
   */
  programs?: true;
  /** On Twitch, under this name, because its own website shows it there. `url` is empty then. */
  twitch?: string;
}
/** What somebody in the country `own` gets to see: 0 the broadcast itself, 1 that for some hours, or the newest programs, 2 often nothing, 3 nothing. */
export const reachOf = (c: Channel, own = ""): 0 | 1 | 2 | 3 =>
  c.home && c.country !== own ? (c.programs ? 1 : 3) : c.doubt ? (c.programs ? 1 : 2) : c.part || (c.programs && !c.url) ? 1 : 0;

export interface Row {
  id: string;
  name: string;
  country: string;
  categories: string;
  is_nsfw: string;
  closed: string;
  website: string;
  alt_names?: string;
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

/** Delivery companies that give each customer an address with the customer's own name in it. */
const DELIVERY = /\.(akamaized\.net|cdnvideo\.ru|mncdn\.com|daioncdn\.net|ercdn\.net|b-cdn\.net|vedge\.infomaniak\.com)$/;
/** Second domains of broadcasters, checked by hand: stream domain, then website. */
const SAME_OWNER: Record<string, string> = {
  "3catdirectes.cat": "3cat.cat",
  "cbsnews.com": "pluto.tv", // both Paramount
  "commavservices.eu": "europa.eu",
  "ebc.com.br": "www.gov.br",
  "etbon.eus": "eitb.eus",
  "getaj.net": "aljazeera.net",
  "nextradiotv.com": "bfmtv.com",
  "nhkworld.jp": "nhk.or.jp",
  "ors.at": "orf.at",
  "pbskids.org": "pbs.org",
  "redbull.com": "redbull.tv",
};
/** Pages about other people's channels, which the directory gives as a website. What they play proves nothing. */
const OTHERS = new Set(["lyngsat.com", "dominicanchannels.com", "canalesdominicanos.live", "gia.tv", "kenyalivetv.co.ke", "watchyour.tv", "giostreaming.app"]);
export const isOthers = (website: string) => OTHERS.has(ownDomain(website) ?? "");

/** Customer names at delivery companies that say less than the whole name of the site. */
const CONFIRMED: Record<string, string> = {
  "yletvworld.akamaized.net": "yle.fi",
  "rtsinfo-d.akamaized.net": "rts.ch",
  "wdrlokalzeit.akamaized.net": "wdr.de",
  "ndrint.akamaized.net": "ndr.de",
  "mdrtvsnhls.akamaized.net": "mdr.de",
};

/** Free platforms that show channels of others, and only in their own player and apps. */
export const PLATFORMS = /(^|\.)(pluto\.tv|rakuten\.tv|samsungtv\.plus|plex\.tv|roku\.com|tubi\.(tv|video)|xumo\.com)$/;

/** Whether a stream comes from the owner of a website. */
export function isOwnStream(url: string, website: string): boolean {
  const from = ownDomain(url);
  const site = ownDomain(website);
  if (!from || !site || PLATFORMS.test(from)) return false;
  if (from === site || SAME_OWNER[from] === site) return true;
  const host = new URL(url).hostname.toLowerCase();
  if (CONFIRMED[host] === site) return true;
  if (!DELIVERY.test(host)) return false;
  const name = site.split(".")[0].replaceAll("-", "");
  const customer = host.split(".")[0];
  const words = customer.split("-");
  // Three letters are found by chance, so they have to stand alone.
  if (name.length < 4) return name.length === 3 && words.some((w) => w.replace(/\d+$/, "") === name);
  return customer.replaceAll("-", "").startsWith(name) || words.some((w) => w.startsWith(name));
}

/** Film channels of known broadcasters, checked by hand. Most others in the directory show films that they do not own. */
const FILM_CHANNELS = new Set(["AlankarTV.in", "Cine34.it", "TVN3.cl", "Charge.us", "3CatPlatsbruts.es"]);
/** Channels made of licensed films and series, or of nothing but selling. */
const LEFT_OUT = new Set(["movies", "series", "shop", "xxx", "classic"]);

/** Everything in one .m3u file of the directory that a browser could play, whoever it comes from. */
export function readEntries(text: string, rows: Map<string, Row>, blocked: Set<string>, films = false): Channel[] {
  const lines = text.split(/\r?\n/);
  const found: Channel[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith("#EXTINF")) continue;
    const url = (lines[i + 1] ?? "").trim(); // an option line here means that the stream wants a disguise
    if (!url.startsWith("https://") || !/\.m3u8(\?|$)/.test(url) || /user-agent|referrer/i.test(lines[i])) continue;
    const row = rows.get(/tvg-id="([^"@]+)/.exec(lines[i])?.[1] ?? "");
    if (!row || !isListable(row, blocked, films) || /\bNBA\b|promo|demo/i.test(`${row.name} ${url}`)) continue;
    found.push({ ...fromRow(row), url, ...(/\[Not 24\/7\]/i.test(lines[i]) && { part: true }), ...(/\[Geo-blocked\]/i.test(lines[i]) && { home: true }) });
  }
  return found;
}
/** Film channels need a closer look at who owns the films, so they only pass when asked for. */
export const isFilm = (row: Row) => /movies|classic/.test(row.categories);
export const isListable = (row: Row, blocked: Set<string>, films = false) =>
  row.is_nsfw !== "TRUE" && !row.closed && !blocked.has(row.id) && !row.categories.split(";").some((c) => LEFT_OUT.has(c) && !((films || FILM_CHANNELS.has(row.id)) && (c === "movies" || c === "classic" || c === "series")));
export const fromRow = (row: Row): Omit<Channel, "url" | "home"> => ({
  id: row.id,
  name: row.name,
  country: row.country === "UK" ? "GB" : row.country,
  categories: row.categories ? row.categories.split(";") : [],
  site: row.website,
});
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
