/**
 * TV channels that carry football and are broadcast free by their owner, outside YouTube.
 * Checked by hand: `url` is on the broadcaster's own server, `dailymotion` is a live video of its verified account there.
 */
export interface Station {
  id: string;
  name: string;
  country: string;
  /** What football it is known to show. */
  shows: string;
  site: string;
  url?: string;
  dailymotion?: string;
  /** The broadcaster sends the picture to these countries only. */
  only?: string[];
}

export const STATIONS: Station[] = [
  { id: "trt-1", name: "TRT 1", country: "TR", shows: "Champions League matches this season", site: "https://www.trt1.com.tr/", url: "https://tv-trt1.medya.trt.com.tr/master.m3u8" },
  { id: "trt-spor", name: "TRT Spor", country: "TR", shows: "Turkey’s public sports channel", site: "https://www.trtspor.com.tr/", url: "https://tv-trtspor1.medya.trt.com.tr/master.m3u8", only: ["TR"] },
  { id: "la-1", name: "La 1", country: "ES", shows: "Big Copa del Rey matches", site: "https://www.rtve.es/play/", url: "https://rtvelivestream.rtve.es/rtvesec/la1/la1_main_dvr.m3u8", only: ["ES"] },
  { id: "teledeporte", name: "Teledeporte", country: "ES", shows: "Copa del Rey and other sport", site: "https://www.rtve.es/play/", url: "https://rtvelivestream.rtve.es/rtvesec/tdp/tdp_main.m3u8", only: ["ES"] },
  { id: "esport3", name: "Esport3", country: "ES", shows: "Women’s and Catalan football", site: "https://www.3cat.cat/esport3/", url: "https://directes-tv-int.3catdirectes.cat/live-content/esport3-hls/master.m3u8", only: ["ES"] },
  { id: "real-madrid-tv", name: "Real Madrid TV", country: "ES", shows: "The club’s own channel, in English", site: "https://www.realmadrid.com/en-US/real-madrid-tv", url: "https://rmtv.akamaized.net/hls/live/2043154/rmtv-en-web/master.m3u8" },
  { id: "rts-senegal", name: "RTS", country: "SN", shows: "Senegal’s national team", site: "https://www.rts.sn/", dailymotion: "x9kctc2" },
  { id: "sertv-deportes", name: "SERTV Deportes", country: "PA", shows: "Panama’s public sports channel", site: "https://sertv.gob.pa/", dailymotion: "x9c10zs" },
  { id: "bolivia-tv", name: "Bolivia TV 7.1", country: "BO", shows: "Bolivia’s national team", site: "https://www.dailymotion.com/BoliviaTV", dailymotion: "x9nzqpo" },
  { id: "bolivia-tv-2", name: "Bolivia TV 7.2", country: "BO", shows: "Second channel of Bolivia TV", site: "https://www.dailymotion.com/BoliviaTV", dailymotion: "x9ny70y" },
  { id: "trece", name: "Trece", country: "PY", shows: "Paraguay’s national team", site: "https://www.dailymotion.com/trecepy", dailymotion: "xak2neu" },
  { id: "unicanal", name: "Unicanal", country: "PY", shows: "Paraguay’s national team", site: "https://www.dailymotion.com/unicanal", dailymotion: "xak2lou" },
];
