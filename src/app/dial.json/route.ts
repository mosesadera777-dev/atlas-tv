import { TV_COUNTRIES, channelsOf } from "@/lib/tv";

export const dynamic = "force-static";

/** What the dial plays: the first channel of every country, and two more for the days when that one shows no picture. */
export const GET = () => Response.json(Object.fromEntries(TV_COUNTRIES.map((c) => [c.code, channelsOf(c.code).slice(0, 3)])));
