import { STATIONS } from "../src/content/stations.ts";
import { darkChannels } from "./lists.ts";

/** The visitor's country, the stations whose broadcaster sends the picture there, and the channels that show no picture these days. */
export const stations = async (country: string, ctx: ExecutionContext): Promise<Response> =>
  Response.json({ country, open: STATIONS.filter((s) => !s.only || s.only.includes(country)).map((s) => s.id), dark: await darkChannels(ctx) }, { headers: { "Cache-Control": "private, max-age=60" } });
