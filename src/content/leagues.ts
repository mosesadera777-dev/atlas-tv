/**
 * The competitions on Atlas TV. Each has the official YouTube channel of the
 * league or federation that owns the rights.
 *
 * Every channel ID was read from the channel's own page on 26 December 2026.
 * Never add one from memory or by its handle: @CAF_Online and @EFL, for
 * example, belong to people who have nothing to do with those bodies.
 */
export type Group = "World" | "Europe" | "Africa" | "Americas" | "Asia and Oceania";
export const GROUPS: Group[] = ["World", "Europe", "Africa", "Americas", "Asia and Oceania"];

export interface League {
  slug: string;
  name: string;
  group: Group;
  /** Country code, for leagues that belong to one country. */
  country?: string;
  channel: string;
  about: string;
  /** Official site, where people find the broadcasters in their country. */
  site: string;
  /** File in openfootball/football.json, with the time zone its kick-off times are in. */
  fixtures?: { file: string; timeZone: string };
  /** Whole matches are blocked nearly everywhere. They stay off the front page unless we know the visitor may see them. */
  limited?: true;
  /** Competition code at football-data.org. */
  data?: string;
}

export const LEAGUES: League[] = [
  { slug: "fifa", name: "FIFA", group: "World", channel: "UCpcTrCXblq78GZrTUTLWeBw", site: "https://www.fifa.com",
    about: "The World Cup’s own channel: goals, films and whole matches from the men’s, women’s and youth tournaments." },
  { slug: "uefa", name: "UEFA", group: "Europe", channel: "UCyGa1YEx9ST66rYrJTGIKOw", site: "https://www.uefa.com", data: "CL",
    about: "European football’s governing body: Champions League moments, national teams and youth competitions." },
  { slug: "premier-league", name: "Premier League", group: "Europe", country: "GB", channel: "UCG5qGWdu8nIRZqJ_GgDwQ-w", site: "https://www.premierleague.com",
    fixtures: { file: "en.1", timeZone: "Europe/London" }, data: "PL",
    about: "England’s top division. Live matches belong to paid broadcasters almost everywhere, so expect goals, archive and analysis here." },
  { slug: "womens-super-league", name: "Women’s Super League", group: "Europe", country: "GB", channel: "UCnQpt1UxLq00NFULxTDHMww", site: "https://www.wslfootball.com",
    about: "England’s top women’s division, and one of the most generous channels in football: it posts matches in full." },
  { slug: "fa-cup", name: "FA Cup", group: "Europe", country: "GB", channel: "UCChcWqwYXCEs657MQ00qVWA", site: "https://www.thefa.com",
    about: "The oldest cup competition in the world, from the first qualifying rounds in August to Wembley in May." },
  { slug: "efl", name: "English Football League", group: "Europe", country: "GB", channel: "UCCmo_NIuQR5eU4AvBa6sEQQ", site: "https://www.efl.com",
    fixtures: { file: "en.2", timeZone: "Europe/London" }, data: "ELC",
    about: "The Championship, League One and League Two: the 72 clubs below the Premier League." },
  { slug: "spfl", name: "Scottish Premiership", group: "Europe", country: "GB", channel: "UCakRszbIjjGYtFrDPeg5Ieg", site: "https://spfl.co.uk",
    about: "Celtic, Rangers, Hearts, Aberdeen and the rest of the Scottish league, with highlights and a weekly round-up." },
  { slug: "laliga", name: "LALIGA", group: "Europe", country: "ES", channel: "UCTv-XvfzLX3i4IGWAm4sbmA", site: "https://www.laliga.com",
    fixtures: { file: "es.1", timeZone: "Europe/Madrid" }, data: "PD",
    about: "Spain’s top division. The league’s channel is mostly in Spanish and strong on goals and long reviews." },
  { slug: "bundesliga", name: "Bundesliga", group: "Europe", country: "DE", channel: "UC6UL29enLNe4mqwTfAyeNuw", site: "https://www.bundesliga.com",
    fixtures: { file: "de.1", timeZone: "Europe/Berlin" }, data: "BL1", limited: true,
    about: "Germany’s top division, in English. Full matches are posted, but the league opens them in very few countries." },
  { slug: "dfb", name: "German federation (DFB)", group: "Europe", country: "DE", channel: "UCfMo0xj-sbdzHuzxvKdu1hw", site: "https://www.dfb.de",
    about: "Germany’s national teams, the DFB-Pokal, and youth cup matches." },
  { slug: "serie-a", name: "Serie A", group: "Europe", country: "IT", channel: "UCBJeMCIeLQos7wacox4hmLQ", site: "https://www.legaseriea.it",
    fixtures: { file: "it.1", timeZone: "Europe/Rome" }, data: "SA",
    about: "Italy’s top division. A busy channel: every goal of a player’s season, every touch of a performance." },
  { slug: "ligue-1", name: "Ligue 1", group: "Europe", country: "FR", channel: "UCQsH5XtIc9hONE1BQjucM0g", site: "https://ligue1.com",
    fixtures: { file: "fr.1", timeZone: "Europe/Paris" }, data: "FL1",
    about: "France’s top division, with player portraits and stories from the clubs." },
  { slug: "ekstraklasa", name: "Ekstraklasa", group: "Europe", country: "PL", channel: "UCdQmcmHM_sbhDvgKvzizOaQ", site: "https://ekstraklasa.org",
    about: "Poland’s top division, in Polish. The league says it posts a cut of every match each week." },
  { slug: "caf", name: "African football (CAF)", group: "Africa", channel: "UCr5K057x3mHroPHsNk9OiwA", site: "https://www.cafonline.com",
    about: "The Confederation of African Football: club competition highlights, and broadcasts of beach, youth and school tournaments." },
  { slug: "kenya", name: "Kenyan football (FKF)", group: "Africa", country: "KE", channel: "UC1ftALcyqQ5zRLMqfOvM5Uw", site: "https://footballkenya.org",
    about: "The Football Kenya Federation: the National Super League, the Women’s Premier League and the national teams." },
  { slug: "concacaf", name: "Concacaf", group: "Americas", channel: "UCqn7r-so0mBLaJTtTms9dAQ", site: "https://www.concacaf.com",
    about: "North and Central America and the Caribbean, with the Champions Cup and the national teams." },
  { slug: "conmebol", name: "CONMEBOL", group: "Americas", channel: "UCzU8-lZlRfkV3nj0RzAZdrQ", site: "https://www.conmebol.com",
    about: "South American football’s confederation: national teams, youth tournaments and archive, in Spanish." },
  { slug: "libertadores", name: "Copa Libertadores", group: "Americas", channel: "UClgFf9mS1mZI2D_vo-ZTpmQ", site: "https://www.conmebol.com",
    about: "South America’s club championship, with films of past campaigns and beach football broadcasts." },
  { slug: "brazil", name: "Brazilian football (CBF)", group: "Americas", country: "BR", channel: "UCdQuDaRww5NkKpQQ1BJBWww", site: "https://www.cbf.com.br", data: "BSA",
    about: "The Brazilian federation: the Seleção, live press conferences and the national competitions, in Portuguese." },
  { slug: "argentina", name: "Liga Profesional Argentina", group: "Americas", country: "AR", channel: "UCJmCVoUfCBQb9lcfXIS8nXQ", site: "https://www.ligaprofesional.ar",
    about: "Argentina’s top division, its reserve league and shows about both, in Spanish." },
  { slug: "liga-mx", name: "Liga MX", group: "Americas", country: "MX", channel: "UCq8BPLXtFeiSFOvmJrknWGg", site: "https://ligamx.net",
    about: "Mexico’s top division and the Expansión league, with films from inside the dressing rooms." },
  { slug: "mls", name: "Major League Soccer", group: "Americas", country: "US", channel: "UCSZbXT5TLLW_i-5W8FZpFsg", site: "https://www.mlssoccer.com",
    about: "The top division of the United States and Canada: highlights and documentaries from the clubs." },
  { slug: "nwsl", name: "NWSL", group: "Americas", country: "US", channel: "UCL4xu08EDu0ZFZsBJUB0chw", site: "https://www.nwslsoccer.com",
    about: "The top women’s league of the United States, with the best of every season." },
  { slug: "usl", name: "United Soccer League", group: "Americas", country: "US", channel: "UCBhFPYpX9WBxYRMGzqLjoMA", site: "https://www.uslsoccer.com",
    about: "The leagues below MLS, among them the USL Championship and League One." },
  { slug: "canada", name: "Canadian Premier League", group: "Americas", country: "CA", channel: "UCySfe9Xs9ynPUHR2-bfT-gg", site: "https://canpl.ca",
    about: "Canada’s own top division: match highlights, interviews and awards." },
  { slug: "j-league", name: "J.League", group: "Asia and Oceania", country: "JP", channel: "UCmQp6ZaAejJKKkXc_Y_lh1A", site: "https://www.jleague.co",
    about: "Japan’s professional league, on its channel for viewers abroad. It posts full matches with English titles." },
  { slug: "k-league", name: "K League", group: "Asia and Oceania", country: "KR", channel: "UCak5ZEX4BjijJcf7fdppuIQ", site: "https://www.kleague.com",
    about: "South Korea’s professional league, in Korean: shows, podcasts and stories from the clubs." },
  { slug: "a-leagues", name: "A-Leagues", group: "Asia and Oceania", country: "AU", channel: "UCzRogd_oK3bzKvAW-4aLuPQ", site: "https://aleagues.com.au",
    about: "The men’s and women’s top divisions of Australia and New Zealand, with matches broadcast on the channel." },
  { slug: "saudi-pro-league", name: "Saudi Pro League", group: "Asia and Oceania", country: "SA", channel: "UCqXAWrjSgLb0EPa_icPt-pw", site: "https://www.spl.com.sa", limited: true,
    about: "Saudi Arabia’s top division, in Arabic and English. Some matches are shown live, in selected countries." },
  { slug: "indian-super-league", name: "Indian Super League", group: "Asia and Oceania", country: "IN", channel: "UCJk-aQ7NZtqYtpcqKDt_vZg", site: "https://www.indiansuperleague.com",
    about: "India’s top division, with goals and stories from Kolkata to Kochi." },
  { slug: "afc-clubs", name: "AFC Champions League", group: "Asia and Oceania", channel: "UCnj0TjaM0wyxkAWW_nz8_1g", site: "https://www.the-afc.com",
    about: "The home of Asia’s club competitions, from the Champions League Elite down." },
  { slug: "afc-asian-cup", name: "AFC Asian Cup", group: "Asia and Oceania", channel: "UCXTRFt1vLvZpahQtiKJjLaQ", site: "https://www.the-afc.com",
    about: "Asia’s national teams at every level, including youth, women’s and beach tournaments, some with full matches." },
];

const bySlug = new Map(LEAGUES.map((l) => [l.slug, l]));
export const getLeague = (slug: string): League | undefined => bySlug.get(slug);
