import MAIN from "../content/main-stations.json" with { type: "json" };
import { reachOf, type Channel } from "./channel-rules.ts";

/** The stations of a country that people look for first, in that order. */
const rank = new Map<string, number>(MAIN.map((id, i) => [id, i]));

/**
 * Those people know come first, then the others, then the doubtful, and last what does not play here. What plays in one
 * country only is no worse than the others for a visitor who is there.
 */
export function byStanding(own = ""): (a: Channel, b: Channel) => number {
  const group = (c: Channel) => Math.max(1, reachOf(c, own));
  const known = (c: Channel) => rank.get(c.id) ?? MAIN.length;
  return (a, b) => group(a) - group(b) || known(a) - known(b);
}

const NONE: ReadonlySet<string> = new Set();
/**
 * Whether somebody in the country `own` can count on a picture. `dark` are the channels that showed none in the last daily
 * tests. Those are made abroad, so they say nothing about one that plays at home only.
 */
export const plays = (c: Channel, own = "", dark = NONE): boolean => reachOf(c, own) < 2 && (c.programs === true || c.home === true || !dark.has(c.id));

/** The one to start with, out of a list in order. */
export const firstOf = (list: Channel[], own = "", dark = NONE): Channel | undefined => list.find((c) => plays(c, own, dark)) ?? list[0];

/**
 * The channels of one country in the order of a list. The first is what most people press and what the dial plays. So if
 * the best-known station is not on the air now, one that is goes before it, but a sermon only where there is nothing else.
 */
export function inOrder(channels: Channel[], own = "", dark = NONE): Channel[] {
  const standing = byStanding(own);
  const list = channels.toSorted((a, b) => Number(plays(b, own, dark)) - Number(plays(a, own, dark)) || standing(a, b));
  const wait = (c: Channel) => (plays(c, own, dark) ? reachOf(c, own) + (c.categories.includes("religious") ? 2 : 0) : 4);
  const best = Math.min(...list.map(wait));
  const first = list.find((c) => wait(c) === best);
  return first && first !== list[0] ? [first, ...list.filter((c) => c !== first)] : list;
}
