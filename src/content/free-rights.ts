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
  link?: string;
  /** Its page here, when its broadcasts play on Atlas TV. */
  here?: string;
  /** Its number among our television channels, when the station itself plays on Atlas TV. */
  tv?: string;
  source: string;
}
export const FREE_RIGHTS_AT = "2026-12-27";

const CAZE = { countries: ["BR"], channel: "CazéTV", link: "https://www.youtube.com/@CazeTV", here: "cazetv" };
const ESPN_BR = { countries: ["BR"], channel: "ESPN Brasil", link: "https://www.youtube.com/@espnbrasil", here: "espn-brasil", source: "https://brazil.espnpressroom.com/press-releases/2026/08/espn-e-disney-iniciam-temporada-da-premier-league-e-da-serie-a-com-760-jogos-e-mais-de-1-500-horas-de-transmissao/" };
const DAZN_FREE = { countries: ["AT", "DE"], channel: "DAZN, free with an account", what: "Matches that DAZN chooses each week", link: "https://www.dazn.com/de-DE/welcome", source: "https://help.dazn.com/hc/en-at/articles/16738769256733-Free-Offer" };
const SPORTYNET = { countries: ["BR"], channel: "SportyNet", link: "https://www.youtube.com/@SportyNetBrasil", here: "sportynet", source: "https://www.football4free.com/en/broadcasters/sportynet/" };
const LIVEMODE = { countries: ["PT"], channel: "LiveModeTV", link: "https://www.youtube.com/@LiveModeTV_PT", here: "livemodetv", source: "https://rr.pt/bola-branca/noticia/futebol-internacional/2026/08/19/jogos-gratis-liga-dos-campeoes-e-premier-league-vao-passar-no-youtube/482339/" };
const SPORTY = { channel: "SportyTV", link: "https://sporty.com", here: "sportytv" };
/** Every station named there has announced it itself, and the page links to that. */
const PL_ABROAD = { league: "premier-league", what: "One match of every round", source: "https://en.wikipedia.org/wiki/List_of_Premier_League_overseas_broadcasters" } as const;
const CL_ABROAD = { league: "uefa", what: "Some matches", source: "https://en.wikipedia.org/wiki/List_of_UEFA_Champions_League,_Europa_League,_Conference_League,_and_Super_Cup_broadcasters" } as const;
const FRIDAYS = "https://www.bundesliga.com/en/bundesliga/news/bundesliga-media-expands-pioneering-uk-and-ireland-youtube-watch-along-coverage-with-jamie-vardy-partnership-goldbridge-2026-27-38838";
const MENA = ["AE", "BH", "DZ", "EG", "IQ", "JO", "KW", "LB", "LY", "MA", "OM", "PS", "QA", "SA", "SY", "TN", "YE"];
const BBC = { countries: ["GB"], channel: "BBC iPlayer", link: "https://www.bbc.co.uk/iplayer" };

export const FREE_RIGHTS: FreeRight[] = [
  { league: "premier-league", ...LIVEMODE, what: "One match of every round" },
  { league: "premier-league", ...ESPN_BR, what: "One match of every round" },
  { league: "premier-league", ...CAZE, what: "One match of a round", source: "https://www.techradar.com/how-to-watch/football/premier-league-2026-27" },
  { ...PL_ABROAD, countries: ["ZA"], channel: "SABC Sport", link: "https://www.sabcsport.co.za/", tv: "SABCSport.za" },
  { ...PL_ABROAD, countries: ["GH", "KE", "NG"], channel: "SportyTV", link: SPORTY.link },
  { ...PL_ABROAD, countries: ["CI"], channel: "NCI", link: "https://www.nci.ci/", tv: "NCI.ci" },
  { ...PL_ABROAD, countries: ["MZ"], channel: "TV Miramar", tv: "TVMiramar.mz" },
  { ...PL_ABROAD, countries: ["NA"], channel: "One Africa TV", link: "https://www.oneafrica.tv/", tv: "OneAfricaTV.na" },
  { ...PL_ABROAD, countries: ["SZ"], channel: "Eswatini TV", link: "https://eswatinitv.co.sz/", tv: "EswatiniTV.sz" },
  { ...PL_ABROAD, countries: ["BJ"], channel: "Bénin TV", link: "https://srtb.bj/" },
  { ...PL_ABROAD, countries: ["BW"], channel: "YTV" },
  { ...PL_ABROAD, countries: ["SN"], channel: "RTS", link: "https://www.rts.sn" },
  { ...PL_ABROAD, countries: ["TZ"], channel: "UTV" },
  { ...PL_ABROAD, countries: ["UG"], channel: "NBS Sport" },
  { ...PL_ABROAD, countries: ["ZM"], channel: "ZNBC", link: "https://www.znbc.co.zm", source: "https://www.openzambia.com/sports/2026/8/22/football-fans-set-for-live-premier-league-action-on-znbc" },
  { ...PL_ABROAD, countries: ["CR"], channel: "Teletica Canal 7", link: "https://www.teletica.com", source: "https://digital506.com/canal-7-emitira-gratis-los-partidos-de-la-premier-league-a-partir-de-este-sabado/" },
  { ...PL_ABROAD, countries: ["SV"], channel: "TCS Canal 4", source: "https://www.tcsahora.com/la-premier-league-llega-a-canal-4-y-tcs-go/" },
  { ...PL_ABROAD, countries: ["HN"], channel: "Deportes TVC", link: "https://www.deportestvc.com", source: "https://www.deportestvc.com/futbol-internacional/deportes-tvc-transmitira-la-premier-league-de-inglaterra-2026-09-09" },
  { league: "laliga", ...CAZE, what: "Most matches", source: "https://onefootball.com/en/news/cazetv-to-show-la-liga-free-and-exclusive-in-brazil-for-six-seasons-42891544" },
  { league: "laliga", ...SPORTYNET, what: "Some matches" },
  { league: "laliga", ...SPORTY, countries: ["GH", "KE", "NG"], what: "One match of every round", source: "https://cybernews.com/stream-online/how-to-watch-la-liga-2026-27-live-stream-every-match-from-anywhere/" },
  { league: "laliga", countries: ["ES"], channel: "DAZN, free with an account", what: "One match of every round", link: "https://www.dazn.com/es-ES/welcome", source: "https://www.laliga.com/iframes/external-consumer-broadcast" },
  { league: "laliga", ...DAZN_FREE },
  { league: "laliga", ...SPORTY, countries: ["ZA"], what: "Some matches", source: "https://en.wikipedia.org/wiki/List_of_La_Liga_broadcasters" },
  { league: "laliga", countries: ["IT"], channel: "Mediaset", what: "Six matches this season", link: "https://www.sportmediaset.mediaset.it", source: "https://football.newstank.ch/article/view/454036/laliga-ea-sports-italy-mediaset-broadcast-six-matches-free-air-under-dazn.html" },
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
  { league: "bundesliga", countries: ["DE"], channel: "RTL", what: "Up to ten matches this season", link: "https://www.rtl.de/", source: "https://www.dslweb.de/news/tv/rtl-bundesliga-live-diese-spiele-zeigt-rtl-kostenlos.php" },
  { league: "bundesliga", countries: ["GB", "IE"], channel: "Overlap Daily", what: "15 Friday matches with Mark Goldbridge", here: "overlap-daily", source: FRIDAYS },
  { league: "bundesliga", countries: ["GB", "IE"], channel: "Jamie Vardy’s Having A Party", what: "Seven Friday matches", here: "vardy-party", source: FRIDAYS },
  { league: "bundesliga", countries: MENA, channel: "MBC Action", what: "Three matches of every round", link: "https://www.mbc.net", source: "https://www.dfl.de/en/news/bundesliga-international-lands-historic-three-year-deal-with-mbc-group-for-the-mena-region/" },
  { league: "ligue-1", ...CAZE, what: "Some matches", source: "https://www.techradar.com/how-to-watch/football-free-on-cazetv" },
  { league: "ligue-1", countries: ["VN"], channel: "VTV", what: "Some matches", link: "https://vtv.vn", source: "https://vtv.vn/dai-truyen-hinh-viet-nam-truc-tiep-giai-vo-dich-quoc-gia-phap-ligue-1-10026120417531119.htm" },
  { league: "uefa", ...LIVEMODE, what: "One match of every matchday" },
  { league: "uefa", countries: ["IE"], channel: "Virgin Media Two and RTÉ 2", what: "Matches of every matchday", link: "https://www.virginmediatelevision.ie/player/live/two", source: "https://www.techradar.com/how-to-watch/football/-champions-league-2026-27-free" },
  { league: "uefa", countries: ["TR"], channel: "TRT 1", what: "Some matches, mostly of the Turkish clubs", link: "https://www.trt1.com.tr/", source: "https://www.techradar.com/how-to-watch/football/-champions-league-2026-27-free" },
  { league: "uefa", countries: ["BE"], channel: "RTL Play", what: "Some matches", link: "https://www.rtlplay.be", source: "https://www.techradar.com/how-to-watch/football/-champions-league-2026-27-free" },
  { ...CL_ABROAD, countries: ["AZ"], channel: "CBC Sport", tv: "CBCSport.az" },
  { ...CL_ABROAD, countries: ["CI"], channel: "NCI", link: "https://www.nci.ci/", tv: "NCI.ci" },
  { ...CL_ABROAD, countries: ["BR"], channel: "SBT" },
  { ...CL_ABROAD, countries: ["PL"], channel: "TVP", link: "https://sport.tvp.pl" },
  { ...CL_ABROAD, countries: ["RS"], channel: "RTS" },
  { ...CL_ABROAD, countries: ["HR"], channel: "HRT" },
  { ...CL_ABROAD, countries: ["BG"], channel: "bTV" },
  { ...CL_ABROAD, countries: ["GR"], channel: "MEGA" },
  { ...CL_ABROAD, countries: ["XK"], channel: "RTK" },
  { ...CL_ABROAD, countries: ["KZ"], channel: "Qazsport" },
  { ...CL_ABROAD, countries: ["JM"], channel: "TVJ" },
  { ...CL_ABROAD, countries: ["CM"], channel: "CRTV" },
  { ...CL_ABROAD, countries: ["CH"], channel: "SRG SSR" },
  { ...CL_ABROAD, countries: ["MU"], channel: "MBC" },
  { ...CL_ABROAD, countries: ["MO"], channel: "TDM" },
];
