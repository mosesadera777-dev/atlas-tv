import type { Big } from "../lib/football.ts";

/**
 * Who shows whole matches of the big leagues live and free this season, looked up by hand. List a broadcaster only when a
 * source says so for 2026/27, and never one that merely shows them to subscribers. FREE_RIGHTS_AT is when we last looked.
 */
export interface FreeRight {
  league: Big;
  countries: string[];
  channel: string;
  /** How much of the season, in a few words. */
  what: string;
  link: string;
  /** Its page here, when its broadcasts play on Atlas TV. */
  here?: string;
  source: string;
}
export const FREE_RIGHTS_AT = "2026-12-27";

const CAZE = { countries: ["BR"], channel: "CazéTV", link: "https://www.youtube.com/@CazeTV", here: "cazetv" };
const ESPN_BR = { countries: ["BR"], channel: "ESPN Brasil", link: "https://www.youtube.com/@espnbrasil", here: "espn-brasil", source: "https://brazil.espnpressroom.com/press-releases/2026/08/espn-e-disney-iniciam-temporada-da-premier-league-e-da-serie-a-com-760-jogos-e-mais-de-1-500-horas-de-transmissao/" };
const DAZN_FREE = { countries: ["AT", "DE"], channel: "DAZN, free with an account", what: "Matches that DAZN chooses each week", link: "https://www.dazn.com/de-DE/welcome", source: "https://help.dazn.com/hc/en-at/articles/16738769256733-Free-Offer" };
const SPORTYNET = { countries: ["BR"], channel: "SportyNet", link: "https://www.youtube.com/@SportyNetBrasil", here: "sportynet", source: "https://www.football4free.com/en/broadcasters/sportynet/" };
const LIVEMODE = { countries: ["PT"], channel: "LiveModeTV", link: "https://www.youtube.com/@LiveModeTV_PT", here: "livemodetv", source: "https://rr.pt/bola-branca/noticia/futebol-internacional/2026/08/19/jogos-gratis-liga-dos-campeoes-e-premier-league-vao-passar-no-youtube/482339/" };
const SPORTY = { channel: "SportyTV", link: "https://sporty.com", here: "sportytv" };
const BBC = { countries: ["GB"], channel: "BBC iPlayer", link: "https://www.bbc.co.uk/iplayer" };

export const FREE_RIGHTS: FreeRight[] = [
  { league: "premier-league", ...LIVEMODE, what: "One match of every round" },
  { league: "premier-league", ...ESPN_BR, what: "One match of every round" },
  { league: "premier-league", ...CAZE, what: "One match of a round", source: "https://www.techradar.com/how-to-watch/football/premier-league-2026-27" },
  { league: "laliga", ...CAZE, what: "Most matches", source: "https://onefootball.com/en/news/cazetv-to-show-la-liga-free-and-exclusive-in-brazil-for-six-seasons-42891544" },
  { league: "laliga", ...SPORTYNET, what: "Some matches" },
  { league: "laliga", ...SPORTY, countries: ["GH", "KE", "NG"], what: "One match of every round", source: "https://cybernews.com/stream-online/how-to-watch-la-liga-2026-27-live-stream-every-match-from-anywhere/" },
  { league: "laliga", countries: ["ES"], channel: "DAZN, free with an account", what: "One match of every round", link: "https://www.dazn.com/es-ES/welcome", source: "https://www.laliga.com/iframes/external-consumer-broadcast" },
  { league: "laliga", ...DAZN_FREE },
  { league: "serie-a", ...BBC, what: "38 matches, one of every round", source: "https://www.telecompaper.com/news/bbc-sport-bbc-alba-to-show-38-live-serie-a-matches-in-202627--1580311" },
  { league: "serie-a", ...SPORTY, countries: ["AO", "BW", "ER", "ET", "GH", "GM", "KE", "LR", "LS", "MW", "MZ", "NA", "NG", "SL", "ST", "SZ", "TZ", "UG", "ZM"], what: "Some matches, on television and in its app", source: "https://www.football4free.com/en/serie-a/" },
  { league: "serie-a", ...ESPN_BR, what: "One match of every round" },
  { league: "serie-a", ...SPORTYNET, what: "Some matches" },
  { league: "serie-a", ...CAZE, what: "Some matches", source: "https://www.techradar.com/how-to-watch/football-free-on-cazetv" },
  { league: "serie-a", countries: ["IT"], channel: "DAZN, free with an account", what: "Up to five matches a season", link: "https://www.dazn.com/it-IT/welcome", source: "https://www.dazn.com/it-IT/news/calcio/lazio-roma-milan-como-streaming-gratis-serie-a-dazn/v4ehbbsj1y351hpp3ux77uz1b" },
  { league: "serie-a", ...DAZN_FREE },
  { league: "bundesliga", countries: ["US"], channel: "Fandango", what: "Around 270 matches", link: "https://athome.fandango.com", source: "https://www.fourfourtwo.com/competition/watch-bundesliga-2026-27-free" },
  { league: "bundesliga", ...BBC, what: "The match of Friday night", source: "https://www.fourfourtwo.com/competition/watch-bundesliga-2026-27-free" },
  { league: "bundesliga", countries: ["BR"], channel: "RomárioTV and CazéTV", what: "Some matches", link: "https://www.youtube.com/@RomarioTVoficial", here: "romariotv", source: "https://www.techradar.com/how-to-watch/football-free-on-cazetv" },
  { league: "bundesliga", countries: ["JP"], channel: "ABEMA", what: "Matches of every round, mainly of clubs with Japanese players", link: "https://abema.tv", source: "https://prtimes.jp/main/html/rd/p/000003697.000064643.html" },
  { league: "bundesliga", countries: ["DE"], channel: "Sat.1 and Joyn", what: "A few big matches", link: "https://www.joyn.de/play/live-tv", source: "https://ran.joyn.de/sports/fussball/bundesliga/bvb-vs1-fsv-mainz05-live-das-bundesliga-duell-im-free-tv-auf-sat1-und-im-kostenlosen-joyn-livestream-235413" },
  { league: "ligue-1", ...CAZE, what: "Some matches", source: "https://www.techradar.com/how-to-watch/football-free-on-cazetv" },
  { league: "uefa", ...LIVEMODE, what: "One match of every matchday" },
  { league: "uefa", countries: ["IE"], channel: "Virgin Media Two and RTÉ 2", what: "Matches of every matchday", link: "https://www.virginmediatelevision.ie/player/live/two", source: "https://www.techradar.com/how-to-watch/football/-champions-league-2026-27-free" },
  { league: "uefa", countries: ["TR"], channel: "TRT 1", what: "Some matches, mostly of the Turkish clubs", link: "https://www.trt1.com.tr/", source: "https://www.techradar.com/how-to-watch/football/-champions-league-2026-27-free" },
  { league: "uefa", countries: ["BE"], channel: "RTL Play", what: "Some matches", link: "https://www.rtlplay.be", source: "https://www.techradar.com/how-to-watch/football/-champions-league-2026-27-free" },
];
