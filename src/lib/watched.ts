import { reachOf, type Channel } from "./channel-rules.ts";
import { byStanding } from "./main-stations.ts";

/** What scripts/watch-channels.mts saw. */
export interface Watched {
  /** The picture moved. */
  ok: boolean;
  /** Seconds until then. */
  after?: number;
  /** Only in the player of the browser itself. */
  native?: true;
  /** Lines of the picture. 0 is sound only. */
  lines?: number;
  why?: string;
  /** When it was watched. */
  at?: string;
  /** On how many days running it showed no picture. */
  missed?: number;
}

/** Closed to the country of the test, which is the United States. */
const CLOSED = /^(manifest|level|frag|key)LoadError (401|403|451)$/;
/** Adds to what was seen now on how many days running a channel showed no picture. Two tests on one day count once. */
export function countMissed(seen: Record<string, Watched>, before: Record<string, Watched>, at: string): Record<string, Watched> {
  const silent = (w: Watched) => !w.ok || !w.lines;
  return Object.fromEntries(
    Object.entries(seen).map(([id, w]) => {
      if (!silent(w)) return [id, { ...w, at }];
      const was = before[id];
      const days = !was || !silent(was) ? 1 : (was.missed ?? 1) + (was.at?.slice(0, 10) === at.slice(0, 10) ? 0 : 1);
      return [id, { ...w, at, missed: days }];
    })
  );
}
/** Those without a picture for two days. The site passes over them until they are back. A closed one may well play at home. */
export const inTheDark = (watched: Record<string, Watched>): string[] => Object.keys(watched).filter((id) => (watched[id].missed ?? 0) > 1 && !CLOSED.test(watched[id].why ?? ""));
/** A format that no browser knows. Pieces that merely do not load may be open in another country. */
const NEVER = /Codec/;
/** Those that showed a picture come first, then those on YouTube and Twitch, then what is on for some hours or shows its newest programs, then the doubtful, and last what plays at home only. */
export const order = (c: Channel) => (reachOf(c) > 0 ? reachOf(c) + 1 : c.url ? 0 : 1);

/** A station without a stream that plays keeps the programs of its own YouTube channel. */
export const onlyPrograms = <C extends Channel>(c: C): C => ({ ...c, url: "", home: undefined, doubt: undefined, native: undefined, part: undefined });

const standing = byStanding();
/** How the list is kept: by country, those that people know first. */
export const inList = (a: Channel, b: Channel) => a.country.localeCompare(b.country) || standing(a, b) || order(a) - order(b);

/** Applies a test to the list. A channel without a picture is marked the first time, and leaves the second. A new one is not even added, nor one that was not watched yet. */
export function applyWatched<C extends Channel>(channels: C[], watched: Record<string, Watched>, isNew: (c: C) => boolean = () => false): { channels: C[]; gone: { c: C; why: string }[] } {
  const gone: { c: C; why: string }[] = [];
  const kept = channels.flatMap((c): C[] => {
    const seen = watched[c.id];
    if (!c.url && !c.twitch) return [c]; // YouTube does not show its player to the computers of the test
    if (!seen) {
      if (isNew(c)) gone.push({ c, why: "not watched yet" });
      return isNew(c) ? [] : [c];
    }
    const { doubt, home, native, ...bare } = c;
    if (seen.ok && seen.lines) return [{ ...bare, ...(seen.native && { native: true }) } as C];
    const rest = { ...bare, ...(native && { native }) };
    const why = seen.ok ? "sound only" : (seen.why ?? "");
    if (home || (CLOSED.test(why) && c.country !== "US")) return [{ ...rest, home: true } as C];
    if (doubt || NEVER.test(why) || isNew(c) || (seen.missed ?? 1) > 2) {
      gone.push({ c, why });
      return c.programs ? [onlyPrograms(c)] : [];
    }
    return [{ ...rest, doubt: true } as C];
  });
  return { channels: kept.sort(inList), gone };
}
