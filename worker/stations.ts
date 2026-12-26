import { STATIONS } from "../src/content/stations.ts";

/** The stations whose broadcaster sends the picture to this country. */
export const stations = (country: string): Response =>
  Response.json({ open: STATIONS.filter((s) => !s.only || s.only.includes(country)).map((s) => s.id) }, { headers: { "Cache-Control": "private, max-age=60" } });
