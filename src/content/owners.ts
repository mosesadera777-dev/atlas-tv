import { getMaker } from "./film-makers.ts";
import { getSeriesMaker } from "./series-makers.ts";

/** Whoever posted a film, trailer or episode. */
export const ownerName = (slug: string) => (getMaker(slug) ?? getSeriesMaker(slug))?.name;
