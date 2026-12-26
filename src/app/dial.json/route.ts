import { TV_COUNTRIES, channelsOf } from "@/lib/tv";

export const dynamic = "force-static";

/** What the dial plays: the first channel of every country. */
export const GET = () => Response.json(Object.fromEntries(TV_COUNTRIES.map((c) => [c.code, channelsOf(c.code)[0]])));
