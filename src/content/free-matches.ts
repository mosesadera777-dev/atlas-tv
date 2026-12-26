/**
 * Big matches that a broadcaster shows free, looked up by hand. List one only when its channel is announced:
 * `source` is where, FREE_MATCHES_AT when we last looked.
 */
export interface FreeMatch {
  home: string;
  away: string;
  /** Kick-off in UTC. */
  at: string;
  competition: string;
  free: {
    country: string;
    channel: string;
    /** Id in stations.ts, when the channel plays on Atlas TV. */
    station?: string;
    /** The broadcaster's own free stream. */
    link: string;
  }[];
  source: string;
}

export const FREE_MATCHES_AT = "2026-12-26";

const BBC = { country: "GB", channel: "BBC One", link: "https://www.bbc.co.uk/iplayer" };
const MEDIASET = { country: "IT", channel: "Mediaset", link: "https://mediasetinfinity.mediaset.it/" };
const TRT = { country: "TR", channel: "TRT 1", station: "trt-1", link: "https://www.trt1.com.tr/" };
const FA = "https://www.thefa.com/news/2026/dec/11/emiates-fa-cup-third-round-broadcast-selections-20261112";

export const FREE_MATCHES: FreeMatch[] = [
  {
    at: "2027-01-03T17:30:00Z", home: "Racing", away: "Athletic Club", competition: "LALIGA",
    free: [{ country: "ES", channel: "DAZN, free with an account", link: "https://www.dazn.com/es-ES/welcome" }],
    source: "https://www.laliga.com/iframes/external-consumer-broadcast",
  },
  {
    at: "2027-01-06T20:00:00Z", home: "CE Europa", away: "Real Madrid", competition: "Copa del Rey",
    free: [
      { country: "ES", channel: "La 1", station: "la-1", link: "https://www.rtve.es/play/videos/directo/la-1/" },
      { country: "ES", channel: "TV3, in Catalan", link: "https://www.3cat.cat/3cat/directes/tv3/" },
    ],
    source: "https://futbolporlatele.com/octavos-de-la-copa-del-rey-2026-2027-partidos-horarios-y-donde-ver-por-tv/",
  },
  {
    at: "2027-01-08T19:30:00Z", home: "Borussia Dortmund", away: "Mainz 05", competition: "Bundesliga",
    free: [{ country: "DE", channel: "Sat.1 and Joyn", link: "https://www.joyn.de/play/live-tv" }],
    source: "https://ran.joyn.de/sports/fussball/bundesliga/bvb-vs1-fsv-mainz05-live-das-bundesliga-duell-im-free-tv-auf-sat1-und-im-kostenlosen-joyn-livestream-235413",
  },
  { at: "2027-01-09T17:15:00Z", home: "Nottingham Forest", away: "Liverpool", competition: "FA Cup", free: [BBC], source: FA },
  { at: "2027-01-10T13:30:00Z", home: "Mansfield Town", away: "Tottenham Hotspur", competition: "FA Cup", free: [BBC], source: FA },
  {
    at: "2027-01-10T20:10:00Z", home: "Thaon", away: "Marseille", competition: "Coupe de France",
    free: [{ country: "FR", channel: "France Télévisions", link: "https://www.france.tv/sport/" }],
    source: "https://www.ouest-france.fr/sport/football/coupe-de-france/coupe-de-france-le-calendrier-et-le-programme-tv-complet-des-16es-de-finale-5f29eb4c-fd53-11f1-ac39-07ca3283b1bc",
  },
  { at: "2027-01-12T20:00:00Z", home: "Roma", away: "Verona", competition: "Coppa Italia", free: [MEDIASET], source: "https://www.dtti.it/sport-tv/coppa-italia-2026-2027-ottavi-tv-mediaset-72793/" },
  { at: "2027-01-13T20:00:00Z", home: "Milan", away: "Monza", competition: "Coppa Italia", free: [MEDIASET], source: "https://www.dtti.it/sport-tv/coppa-italia-2026-2027-ottavi-tv-mediaset-72793/" },
  { at: "2027-01-19T17:45:00Z", home: "Galatasaray", away: "Feyenoord", competition: "Champions League", free: [TRT], source: "https://www.milliyet.com.tr/bilgi-rehberi/galatasaray-feyenoord-maci-ne-zaman-saat-kacta-ve-hangi-kanalda-uefa-sampiyonlar-ligi-7-hafta-galatasaray-maci-tarihi-7723122" },
  { at: "2027-01-20T17:45:00Z", home: "Fenerbahçe", away: "Villarreal", competition: "Champions League", free: [TRT], source: "https://www.sporekrani.com/home/match/502840/2027/01/20/fenerbahce-villarreal-uefa-sampiyonlar-ligi-hangi-kanalda" },
  { at: "2027-01-26T20:00:00Z", home: "Atalanta", away: "Udinese", competition: "Coppa Italia", free: [MEDIASET], source: "https://www.dtti.it/sport-tv/coppa-italia-2026-2027-ottavi-tv-mediaset-72793/" },
];
