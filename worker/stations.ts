import { STATIONS } from "../src/content/stations.ts";

/** The visitor's country, and the stations whose broadcaster sends the picture there. */
export const stations = (country: string): Response =>
  Response.json({ country, open: STATIONS.filter((s) => !s.only || s.only.includes(country)).map((s) => s.id) }, { headers: { "Cache-Control": "private, max-age=60" } });
