/**
 * Finds out from a broadcaster's own web page which stream is its own.
 * A page that plays a stream, or links to a YouTube channel, vouches for it.
 */
import { PLATFORMS, ownDomain } from "./channel-rules.ts";
import { sameChannel } from "./same-channel.ts";

/** Page source with the usual ways of hiding slashes undone. */
export const plain = (html: string) =>
  html.replace(/\\u002[fF]|\\\/|%2[fF]|&#x2[fF];|&#47;/g, "/").replace(/%3[aA]|\\u003[aA]/g, ":").replace(/&amp;|\\u0026|%26/g, "&").replace(/\\u003[dD]|%3[dD]/g, "=").replace(/%3[fF]/g, "?");

/** Whether the page plays this stream: its address, or the ID of the stream next to the name of the same service. */
export function vouchesFor(page: string, stream: string): boolean {
  const url = new URL(stream);
  const folder = url.pathname.replace(/[^/]*$/, "");
  if (folder.length > 3 && page.includes(url.host + folder)) return true;
  if (page.includes(url.host + url.pathname)) return true;
  const service = ownDomain(stream);
  if (!service || !page.includes(service)) return false;
  // "live-stream-playlist/5f1b…​.m3u8" is played by "embed/5f1b…". Short or plain words prove nothing.
  return url.pathname
    .split(/[/.]/)
    .concat(url.hostname.split(".")[0])
    .some((part) => part.length >= 10 && /\d/.test(part) && !/^(playlist|chunklist|index)/i.test(part) && new RegExp(`(^|[^\\w-])${part.replace(/[^\w-]/g, "\\$&")}([^\\w-]|$)`).test(page));
}

/** Platforms that only allow their own player, servers of advertisements, and addresses made for one visitor and one hour. */
const NOT_OURS = /\.(ttvnw\.net|okcdn\.ru|googlevideo\.com|dmcdn\.net|dailymotion\.com|fbcdn\.net|vkuser\.net|vkvideo\.ru|mycdn\.me|vimeocdn\.com|vimeo\.com|tiktokcdn\.com|getpublica\.com|vidmind\.com|files\.wordpress\.com|mixcloud\.com|ads\.ottera\.tv|mux\.dev)$/;
const FOR_ONE = /[?&/](token|bcdn_token|e|exp|expires?|hash|sig|signature|hdnts|hdnea|wmsAuthSign|nimblesessionid|sid|st|md5|auth|key|policy|spark|hdntl)=|\/(sig|expires|token)\/|\/eyJ|live-video\.net\/v1\/playlist\//i;
const DAY = 86_400;
const DECODED = /(^|[^\d.])(?!127\.)\d{1,3}(\.\d{1,3}){3}([^\d.]|$)|"exp":\d/;
/**
 * Addresses with the hour at which they end, or with the visitor's own number on the internet. Many players get one from
 * their website for every visit, so it would be dead a few hours after it came on the list.
 */
export function isForOneVisit(url: string, now = Date.now() / 1000): boolean {
  if (/[?&](u?ip=\d|_upt=)/i.test(url)) return true;
  if ([...url.matchAll(/(?<!\d)1\d{9}(?!\d)/g)].some(([time]) => Number(time) > now - 10 * DAY && Number(time) < now + 30 * DAY)) return true;
  // The same, but written in base64.
  return [...url.matchAll(/[\w+/-]{20,}/g)].some(([word]) => word.split("/").some((part) => part.length >= 20 && DECODED.test(atob64(part))));
}
const atob64 = (text: string) => {
  try {
    return atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  } catch {
    return "";
  }
};
export const isLasting = (url: string) => URL.canParse(url) && !NOT_OURS.test(new URL(url).hostname) && !PLATFORMS.test(new URL(url).hostname) && !FOR_ONE.test(url) && !isForOneVisit(url);
/** Without what some players add against caches, to count their visitors, or to begin at a certain hour. */
export const tidy = (url: string) =>
  url
    .replace(/([?&])(_=\d+|(_t|t|cb|avcb|(client|session)Id)=\d{13}(-\w+)?|session=\w{22}|t=\d{4}-\d\d-\d\d[^&]*|v(begin|end)=\d+|CMCD=[^&]*|parentOrigin=[^&]*|protocol=llhlsbeta)(?=&|$)/g, "$1")
    .replace(/&&+/g, "&")
    .replace("?&", "?")
    .replace(/[?&]$/, "");

/** Streams that the page itself plays. */
export const streamsOn = (page: string): string[] => {
  const found = new Set<string>();
  // From every ".m3u8" back to where its address begins, which stays quick on any page.
  for (let at = page.indexOf(".m3u8"); at >= 0; at = page.indexOf(".m3u8", at + 5)) {
    const before = page.slice(Math.max(0, at - 250), at);
    const start = before.lastIndexOf("https://");
    if (start < 0) continue;
    const url = before.slice(start) + ".m3u8" + (/^\?[^\s"'<>\\|)]{0,200}/.exec(page.slice(at + 5, at + 206))?.[0] ?? "");
    if (/^https:\/\/[\w.-]+(:\d+)?\/[^\s"'<>\\|)]*$/.test(url)) found.add(url);
  }
  return [...found];
};

/** YouTube channels that the page links to, the most frequent first. */
export function youtubeOn(page: string): string[] {
  const count = new Map<string, number>();
  for (const [, id, handle, old] of page.matchAll(/youtube(?:-nocookie)?\.com\/(?:(?:channel\/|embed\/live_stream\/?\?(?:[^"'\s]*&)?channel=)(UC[\w-]{22})|(@[\w.%-]{3,60})|((?:c|user)\/[\w.%-]{2,60}))/g)) {
    const key = id ?? handle ?? old;
    count.set(key, (count.get(key) ?? 0) + (id ? 2 : 1));
  }
  return [...count].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

const LIVE = /live|vivo|direct|diret|dirett|canl[iı]|watch|online|stream|izle|u[zž]ivo|[zž]iv[eě]|na-?[zż]ywo|zhivo|player|pr[ií]mo|sehen|kijk|регистр|эфир|ефір|прям|на-живо|بث|مباشر|直播|en-?vivo|señal|senal|ao-?vivo|tv\/?$/i;
const readable = (href: string) => {
  try {
    return decodeURI(href);
  } catch {
    return href;
  }
};
/** Pages of the same site where the live picture may be, and players inside the page. */
export function nextPages(page: string, at: string): { links: string[]; frames: string[] } {
  const home = ownDomain(at);
  const full = (href: string) => {
    try {
      const u = new URL(href.replaceAll("&amp;", "&"), at);
      u.hash = "";
      return /^https?:$/.test(u.protocol) ? u.href : null;
    } catch {
      return null;
    }
  };
  const links = [...page.matchAll(/<a\b[^<>]{0,300}?href=["']([^"'<>]{1,400})["'][^<>]{0,300}>([\s\S]{0,200}?)<\/a>/gi)]
    .map(([, href, text]) => ({ url: full(href), score: (LIVE.test(readable(href).slice(-60)) ? 1 : 0) + (LIVE.test(text.replace(/<[^>]+>/g, " ").slice(0, 60)) ? 1 : 0) }))
    .filter((l): l is { url: string; score: number } => !!l.url && l.score > 0 && ownDomain(l.url) === home && l.url !== at && !/\.(pdf|jpe?g|png|mp[34]|apk)$/i.test(l.url))
    .sort((a, b) => b.score - a.score || a.url.length - b.url.length);
  const frames = [...page.matchAll(/<iframe\b[^<>]{0,500}?src=["']([^"'<>]{1,800})["']/gi)].flatMap(([, src]) => full(src) ?? []).filter((u) => !/youtube|facebook|google|twitter|instagram|doubleclick|recaptcha|spotify|maps/i.test(u));
  return { links: [...new Set(links.map((l) => l.url))], frames: [...new Set(frames)] };
}

/** On the website of a house with several channels: the page of each one, by the name in the link. */
export function linksTo(page: string, at: string, channels: { id: string; name: string }[]): { id: string; url: string }[] {
  const found = new Map<string, string>();
  for (const [, href, inner] of page.matchAll(/<a\b[^<>]{0,300}?href=["']([^"'<>]{1,400})["'][^<>]{0,300}>([\s\S]{0,400}?)<\/a>/gi)) {
    const text = inner.replace(/<[^>]+>/g, " ").trim();
    if (text.length > 60) continue; // a headline
    let url: URL;
    try {
      url = new URL(href.replaceAll("&amp;", "&"), at);
    } catch {
      continue;
    }
    if (ownDomain(url.href) !== ownDomain(at) || !/^https?:$/.test(url.protocol)) continue;
    // A link that would fit two channels proves nothing about either.
    const fits = channels.filter((c) => sameChannel([c.name], `${text} ${readable(url.pathname).replace(/[/_-]+/g, " ")}`));
    if (fits.length === 1 && !found.has(fits[0].id)) found.set(fits[0].id, url.href);
  }
  return [...found].map(([id, url]) => ({ id, url }));
}

/** Whether robots.txt closes a path to everybody. */
export function closed(robots: string, path: string): boolean {
  let everybody = false;
  let naming = false;
  const rules: { allow: boolean; start: string }[] = [];
  for (const line of robots.split(/\r?\n/)) {
    const [, key, value] = /^\s*([\w-]+)\s*:\s*([^#]*)/.exec(line) ?? [];
    if (!key) continue;
    if (/^user-agent$/i.test(key)) {
      everybody = naming ? everybody || value.trim() === "*" : value.trim() === "*";
      naming = true;
    } else {
      naming = false;
      if (everybody && /^(dis)?allow$/i.test(key) && value.trim()) rules.push({ allow: /^allow$/i.test(key), start: value.trim().split("*")[0] });
    }
  }
  const hit = rules.filter((r) => path.startsWith(r.start)).sort((a, b) => b.start.length - a.start.length || Number(b.allow) - Number(a.allow))[0];
  return !!hit && !hit.allow;
}
