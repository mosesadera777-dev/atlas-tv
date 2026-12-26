/** Leagues the predictor covers. */
export interface PredictorLeague {
  slug: string;
  name: string;
  country: string;
  /** File in openfootball/football.json (public domain), and the time zone of its kick-off times. */
  file: string;
  timeZone: string;
  /** Competition code at football-data.org. */
  code: string;
  /** Page of the league on this site. */
  league?: string;
}

export const PREDICTOR_LEAGUES: PredictorLeague[] = [
  { slug: "premier-league", name: "Premier League", country: "GB", file: "en.1", timeZone: "Europe/London", code: "PL", league: "premier-league" },
  { slug: "championship", name: "Championship", country: "GB", file: "en.2", timeZone: "Europe/London", code: "ELC", league: "efl" },
  { slug: "laliga", name: "LALIGA", country: "ES", file: "es.1", timeZone: "Europe/Madrid", code: "PD", league: "laliga" },
  { slug: "bundesliga", name: "Bundesliga", country: "DE", file: "de.1", timeZone: "Europe/Berlin", code: "BL1", league: "bundesliga" },
  { slug: "serie-a", name: "Serie A", country: "IT", file: "it.1", timeZone: "Europe/Rome", code: "SA", league: "serie-a" },
  { slug: "ligue-1", name: "Ligue 1", country: "FR", file: "fr.1", timeZone: "Europe/Paris", code: "FL1", league: "ligue-1" },
  { slug: "eredivisie", name: "Eredivisie", country: "NL", file: "nl.1", timeZone: "Europe/Amsterdam", code: "DED" },
  { slug: "liga-portugal", name: "Liga Portugal", country: "PT", file: "pt.1", timeZone: "Europe/Lisbon", code: "PPL", league: "portugal" },
];

export const getPredictorLeague = (slug: string): PredictorLeague | undefined => PREDICTOR_LEAGUES.find((l) => l.slug === slug);
/** The first league lives on /predictor itself. */
export const predictorPath = (slug: string): string => (slug === PREDICTOR_LEAGUES[0].slug ? "/predictor" : `/predictor/${slug}`);
