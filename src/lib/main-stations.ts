import MAIN from "../content/main-stations.json" with { type: "json" };
import type { Channel } from "./channel-rules.ts";

/** The stations of a country that people look for first, in that order. */
const rank = new Map<string, number>(MAIN.map((id, i) => [id, i]));

/**
 * Those people know come first, then the others, then the doubtful, and last what does not play here. What plays in one
 * country only is no worse than the others for a visitor who is there.
 */
export function byStanding(own = ""): (a: Channel, b: Channel) => number {
  const group = (c: Channel) => (c.home && c.country !== own ? 3 : c.doubt ? 2 : 0);
  const known = (c: Channel) => rank.get(c.id) ?? MAIN.length;
  return (a, b) => group(a) - group(b) || known(a) - known(b);
}
