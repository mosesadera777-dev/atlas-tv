import channelData from "@/data/channels.json";
import football from "@/data/football.json";
import { getLeague } from "@/content/leagues";
import { COUNTRIES, type Country } from "@/lib/countries";
import type { Channel } from "@/lib/channel-rules";
import { merge, type Video } from "@/lib/feed";
import type { Fixture } from "@/lib/fixtures";
import { count } from "@/lib/format";
import { BIG, type Big } from "@/lib/football";
import { inOrder } from "@/lib/main-stations";

const byCountry = new Map([...Map.groupBy(channelData.channels as Channel[], (c) => c.country)].map(([code, list]) => [code, inOrder(list)]));
export const CHANNELS: Channel[] = [...byCountry.values()].flat();
export const CHANNELS_AT = channelData.syncedAt;
export const FOOTBALL_AT = football.syncedAt;

export const channelsOf = (code: string): Channel[] => byCountry.get(code) ?? [];
/** Countries with at least one channel. Only these are printed on the dial and named to search engines. */
export const TV_COUNTRIES: Country[] = COUNTRIES.filter((c) => byCountry.has(c.code));
/** "4 live channels and 2 that show their newest programs" */
export function howMany(channels: Channel[]): string {
  const live = channels.filter((c) => c.url || c.video || c.twitch).length;
  const rest = channels.length - live;
  return [live > 0 && count(live, "live channel"), rest > 0 && (live > 0 ? `${rest} with ${rest === 1 ? "its" : "their"} newest programs` : `${count(rest, "channel")} with ${rest === 1 ? "its" : "their"} newest programs`)].filter(Boolean).join(" and ");
}

const videos = football.videos as Record<string, Video[]>;
export const videosOf = (slug: string): Video[] => videos[slug] ?? [];
export const fixturesOf = (slug: string): Fixture[] => (football.fixtures as Record<string, Fixture[]>)[slug] ?? [];
/** The next matches of the big leagues in the season plan, a few of each. */
export const bigPlan = (each: number): Partial<Record<Big, Fixture[]>> => Object.fromEntries(BIG.flatMap((l) => (fixturesOf(l).length ? [[l, fixturesOf(l).slice(0, each)]] : [])));
export const allMatches = (): Video[] => merge(...Object.values(videos)).filter((v) => v.match && !getLeague(v.by ?? v.league)?.limited);
