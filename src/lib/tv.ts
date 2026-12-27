import channelData from "@/data/channels.json";
import football from "@/data/football.json";
import { getLeague } from "@/content/leagues";
import { COUNTRIES, type Country } from "@/lib/countries";
import type { Channel } from "@/lib/channel-rules";
import { merge, type Video } from "@/lib/feed";
import type { Fixture } from "@/lib/fixtures";
import { BIG, type Big } from "@/lib/football";

export const CHANNELS: Channel[] = channelData.channels as Channel[];
export const CHANNELS_AT = channelData.syncedAt;
export const FOOTBALL_AT = football.syncedAt;

const byCountry = Map.groupBy(CHANNELS, (c) => c.country);
export const channelsOf = (code: string): Channel[] => byCountry.get(code) ?? [];
/** Countries with at least one channel. Only these are printed on the dial and have a page. */
export const TV_COUNTRIES: Country[] = COUNTRIES.filter((c) => byCountry.has(c.code));

const videos = football.videos as Record<string, Video[]>;
export const videosOf = (slug: string): Video[] => videos[slug] ?? [];
export const fixturesOf = (slug: string): Fixture[] => (football.fixtures as Record<string, Fixture[]>)[slug] ?? [];
/** The next matches of the big leagues in the season plan, a few of each. */
export const bigPlan = (each: number): Partial<Record<Big, Fixture[]>> => Object.fromEntries(BIG.flatMap((l) => (fixturesOf(l).length ? [[l, fixturesOf(l).slice(0, each)]] : [])));
export const allMatches = (): Video[] => merge(...Object.values(videos)).filter((v) => v.match && !getLeague(v.by ?? v.league)?.limited);
