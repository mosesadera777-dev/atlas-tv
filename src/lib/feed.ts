import { competitionOf } from "./competition.ts";

/**
 * Reads the public feed that YouTube offers for every playlist. Shared by the
 * site, the Worker and the sync script, so it uses nothing but strings.
 */
export interface Video {
  id: string;
  title: string;
  /** When it was published, or when the broadcast began. ISO 8601, UTC. */
  at: string;
  league: string;
  /** The broadcaster that posted it, if it was not the league itself. */
  by?: string;
  /** A whole match: a broadcast or a full replay, not highlights. */
  match: boolean;
  /** Only known when the Worker has a YouTube key. */
  live?: boolean;
  /** Planned start of a broadcast that has not begun. Only known with a YouTube key. */
  starts?: string;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'" };
const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, name: string) => ENTITIES[name]);
const between = (s: string, tag: string) => new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(s)?.[1] ?? "";

/** Every channel "UC…" has lists of its own: "UULF…" is videos without Shorts, "UULV…" is live broadcasts. */
export const feedUrl = (channelId: string, list: "videos" | "live") =>
  `https://www.youtube.com/feeds/videos.xml?playlist_id=${list === "live" ? "UULV" : "UULF"}${channelId.slice(2)}`;

const NOT_A_MATCH =
  /(^|[^\p{L}])(highlights?|melhores momentos|res[uú]men|resumo|draw|draft|sorteo|sorteio|press|coletiva|confer[eê]ncia\w*|conference(?! league)|podcast|convoca\p{L}*|launch|preview|previa|ceremony|\w*awards?|watch ?along|reaction|best of|goals?|training|treino|entrenamiento|warm.?up|irl|show|nominees|relive|film|sav|build.?up|watch ?party|sem imagens|no images|p(r[eé]|[oó]s).?jogo|pre-?match|pre.?show|post.?show|coletiva|debate|futsal|first \d+ minutes|part (one|two|\d))(?!\p{L})|ملخص|مؤتمر|قرعة|matbuot|\be(cpl|football|sports)|\?/iu;
/** "Watch party" means a match without its pictures, but not in the name of this show, which has the rights. */
const OWN_SHOW = /(Jamie Vardy)['’]s Having A Watch Party/i;
const TWO_TEAMS = /\S\s+(vs?\.?|x|-|–|—|🆚)\s+\S/iu;
/** "The match of A and B", as Arabic channels put it. */
const ARABIC = /مباراة\s.*\S\s+(و|🆚|-)\s*\S/u;

/** Broadcasts are matches when their title names two teams. Other videos have to say so. */
export function isMatch(title: string, list: "videos" | "live"): boolean {
  if (/\bfull (match|replay)\b(?! (highlights|reaction))|\bpartido completo\b|\bjogo completo\b/i.test(title)) return true;
  return list === "live" && !NOT_A_MATCH.test(title) && title.split("|").some((part) => TWO_TEAMS.test(part) || ARABIC.test(part));
}

export function parseFeed(xml: string, league: string, list: "videos" | "live", limit = 15): Video[] {
  return xml
    .split("<entry>", limit + 1)
    .slice(1)
    .flatMap((entry) => {
      const id = between(entry, "yt:videoId");
      const title = decode(between(entry, "title")).trim().replace(OWN_SHOW, "$1");
      const at = between(entry, "published");
      if (!/^[\w-]{11}$/.test(id) || !title || Number.isNaN(Date.parse(at)) || entry.includes("/shorts/")) return [];
      return [{ id, title, at: new Date(at).toISOString(), league, match: isMatch(title, list) }];
    });
}

const rank = (v: Video) => (v.live ? 0 : v.starts ? 1 : 2);

/** Live comes first, then what starts next, then the newest. */
export const byInterest = (a: Video, b: Video): number =>
  rank(a) - rank(b) || (a.starts && b.starts ? a.starts.localeCompare(b.starts) : b.at.localeCompare(a.at));

/** Newest first, each video once. The broadcast list knows better whether something is a match, so it goes first. */
export function merge(...lists: Video[][]): Video[] {
  const seen = new Set<string>();
  return lists
    .flat()
    .filter((v) => !seen.has(v.id) && seen.add(v.id))
    .sort((a, b) => b.at.localeCompare(a.at));
}

/**
 * Files a broadcaster's videos under the competition they show. What belongs to none
 * of ours is left out, because most of these channels also show other sports.
 */
export function fileUnder(videos: Video[], channel: { slug: string; covers?: string[]; footballOnly?: boolean; only?: string }): Video[] {
  if (channel.only) videos = videos.filter((v) => v.title.includes(channel.only!));
  if (!channel.covers) return videos;
  return videos.flatMap((v) => {
    const league = competitionOf(v.title) ?? (channel.footballOnly && v.match ? channel.slug : null);
    return league ? [{ ...v, league, by: channel.slug }] : [];
  });
}
