import { fromRow, reachOf, type Channel, type Row } from "./channel-rules.ts";
import { sameChannel } from "./same-channel.ts";

/** What scripts/programs.mts notes about the YouTube channel of a station. */
export interface Found {
  tube: string;
  /** Who says that it is theirs: their own website, or a search, which needs a second look. */
  by: "website" | "search";
  /** Its description names the website of the station. */
  links: boolean;
  name: string;
  country?: string;
  about: string;
  followers: number;
  videos: number;
  /** Of its newest twenty videos and twenty broadcasts, how many play on other sites and nearly everywhere. */
  usable: number;
  /** Day of the newest of them. */
  newest: string;
  /** Length of the middle one. */
  minutes: number;
  titles: string[];
}

/** A country with so many channels that play for everybody needs no programs. */
export const ENOUGH = 8;
const DAY = 86_400_000;
/** Days since the newest program. Where a country has nothing else, an older one is better than none. */
const FRESH = 45;
const LAST_RESORT = 360;
/** With fewer, the same ones would come round again and again. */
const FEWEST = 5;
/** A channel whose middle video is shorter, in minutes, has trailers and clips. */
const SHORTEST = 3;

const isReligious = (c: { categories: string[] }) => c.categories.includes("religious");

/**
 * Adds the newest programs of stations that cannot be watched live, or not by everybody, until their country has enough.
 * `found` is in the order of importance. `known` are stations whose channel somebody has looked at.
 */
export function addPrograms(channels: Channel[], found: Record<string, Found>, rows: Map<string, Row>, known: ReadonlySet<string>, today: string): { channels: Channel[]; added: string[]; passed: Record<string, string> } {
  const list = new Map(channels.map((c) => [c.id, c]));
  /** Programs that are looked at again count when their turn comes. */
  const again = (c: Channel) => !!c.programs && c.id in found;
  const taken = new Set(channels.filter((c) => c.tube && !again(c)).map((c) => c.tube!));
  const added: string[] = [];
  const passed: Record<string, string> = {};
  const open = new Map<string, number>();
  for (const c of channels) if (!again(c) && reachOf(c) < 2 && !isReligious(c)) open.set(c.country, (open.get(c.country) ?? 0) + 1);

  for (const [id, f] of Object.entries(found)) {
    const row = rows.get(id);
    if (!row) continue;
    const c = fromRow(row);
    const on = list.get(id);
    const have = open.get(c.country) ?? 0;
    const age = (Date.parse(today) - Date.parse(f.newest || "2000-01-01")) / DAY;
    const unfit =
      f.usable < FEWEST ? `${f.usable} programs that play everywhere`
      : f.by === "search" && !f.links && !known.has(id) ? "is it theirs?"
      : !known.has(id) && !sameChannel([row.name, ...(row.alt_names ?? "").split(";")], f.name) ? "it has another name"
      : f.minutes < SHORTEST ? "clips"
      : age > (have < 2 ? LAST_RESORT : FRESH) ? `nothing new since ${f.newest}`
      : taken.has(f.tube) ? "its channel is on the site under another name"
      : "";
    if (unfit && on?.programs) {
      // The stream of its own stays, if it has one.
      if (on.url) list.set(id, { ...on, tube: undefined, programs: undefined });
      else list.delete(id);
    }
    if (unfit || (!on && (have >= ENOUGH || (isReligious(c) && have > 0)))) {
      passed[id] = unfit || "its country has enough";
      continue;
    }
    taken.add(f.tube);
    list.set(id, { ...(on ?? { ...c, url: "" }), tube: f.tube, programs: true });
    open.set(c.country, have + 1);
    added.push(id);
  }
  return { channels: [...list.values()], added, passed };
}
