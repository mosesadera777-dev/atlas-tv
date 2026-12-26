/**
 * TV channels that carry football and are broadcast free by their owner, outside YouTube.
 * Checked by hand: `url` is on the broadcaster's own server. Dailymotion is no source: since 2026 its player
 * answers "Forbidden" on every site that does not pay for a player ID.
 */
export interface Station {
  id: string;
  name: string;
  country: string;
  /** What football it is known to show. */
  shows: string;
  site: string;
  url: string;
  /** The broadcaster sends the picture to these countries only. */
  only?: string[];
}

export const STATIONS: Station[] = [
  { id: "trt-1", name: "TRT 1", country: "TR", shows: "Champions League matches this season", site: "https://www.trt1.com.tr/", url: "https://tv-trt1.medya.trt.com.tr/master.m3u8" },
  { id: "trt-spor", name: "TRT Spor", country: "TR", shows: "Turkey’s public sports channel", site: "https://www.trtspor.com.tr/", url: "https://tv-trtspor1.medya.trt.com.tr/master.m3u8", only: ["TR"] },
  { id: "la-1", name: "La 1", country: "ES", shows: "Big Copa del Rey matches", site: "https://www.rtve.es/play/", url: "https://rtvelivestream.rtve.es/rtvesec/la1/la1_main_dvr.m3u8", only: ["ES"] },
  { id: "teledeporte", name: "Teledeporte", country: "ES", shows: "Copa del Rey and other sport", site: "https://www.rtve.es/play/", url: "https://rtvelivestream.rtve.es/rtvesec/tdp/tdp_main.m3u8", only: ["ES"] },
  { id: "esport3", name: "Esport3", country: "ES", shows: "Women’s and Catalan football", site: "https://www.3cat.cat/esport3/", url: "https://directes-tv-int.3catdirectes.cat/live-content/esport3-hls/master.m3u8", only: ["ES"] },
  { id: "sportitalia", name: "Sportitalia", country: "IT", shows: "Matches of Italy’s youth league", site: "https://sportitalialive.it/sihd/", url: "https://distribution.sportitalialive.it/sportitalia/sihd_abr2/playlist.m3u8" },
  { id: "solocalcio", name: "Solocalcio", country: "IT", shows: "Sportitalia’s football-only channel", site: "https://sportitalialive.it/sisolocalcio/", url: "https://distribution.sportitalialive.it/sportitalia/sisolocalcio_abr/playlist.m3u8" },
  { id: "lazio", name: "Lazio Style Channel", country: "IT", shows: "The club’s own channel, in Italian", site: "https://sportitalialive.it/laziostyle/", url: "https://distribution.sportitalialive.it/origin/laziostyle_abr/playlist.m3u8" },
  { id: "real-madrid-tv", name: "Real Madrid TV", country: "ES", shows: "The club’s own channel, in English", site: "https://www.realmadrid.com/en-US/real-madrid-tv", url: "https://rmtv.akamaized.net/hls/live/2043154/rmtv-en-web/master.m3u8" },
];
