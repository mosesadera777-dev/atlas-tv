import years from "@/data/film-years.json";
import { getMaker } from "@/content/film-makers";
import type { Film } from "./cinema";
import { yearInTitle } from "./year-in-title";

/** The year that a film was made. Nollywood producers show their films on YouTube first, so there it is the day it was put up. */
export const filmYear = (f: Film): number | undefined => yearInTitle(f.title) ?? (years as Record<string, number>)[f.id] ?? (getMaker(f.by)?.room === "nollywood" ? Number(f.at.slice(0, 4)) : undefined);
