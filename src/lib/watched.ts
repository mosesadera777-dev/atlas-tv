import type { Channel } from "./channel-rules.ts";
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
}

/** Closed to the country of the test, which is the United States. */
const CLOSED = /^(manifest|level|frag|key)LoadError (401|403|451)$/;
/** A format that no browser knows. Pieces that merely do not load may be open in another country. */
const NEVER = /Codec/;
/** Those that showed a picture come first, then those on YouTube and Twitch, then the doubtful, and last what plays at home only. */
export const order = (c: Channel) => (c.home ? 3 : c.doubt ? 2 : c.video || c.twitch ? 1 : 0);

const standing = byStanding();

/** Applies a test to the list. A channel without a picture is marked the first time, and leaves the second. A new one is not even added, nor one that was not watched yet. */
export function applyWatched<C extends Channel>(channels: C[], watched: Record<string, Watched>, isNew: (c: C) => boolean = () => false): { channels: C[]; gone: { c: C; why: string }[] } {
  const gone: { c: C; why: string }[] = [];
  const kept = channels.flatMap((c): C[] => {
    const seen = watched[c.id];
    if (c.video) return [c];
    if (!seen) {
      if (isNew(c)) gone.push({ c, why: "not watched yet" });
      return isNew(c) ? [] : [c];
    }
    const { doubt, home, native, ...bare } = c;
    if (seen.ok && seen.lines) return [{ ...bare, ...(seen.native && { native: true }) } as C];
    const rest = { ...bare, ...(native && { native }) };
    const why = seen.ok ? "sound only" : (seen.why ?? "");
    if (home || (CLOSED.test(why) && c.country !== "US")) return [{ ...rest, home: true } as C];
    if (doubt || NEVER.test(why) || isNew(c)) {
      gone.push({ c, why });
      return [];
    }
    return [{ ...rest, doubt: true } as C];
  });
  return { channels: kept.sort((a, b) => a.country.localeCompare(b.country) || standing(a, b) || order(a) - order(b)), gone };
}
