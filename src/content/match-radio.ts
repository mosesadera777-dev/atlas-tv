import type { Big } from "../lib/football.ts";

/**
 * Radio stations that commentate matches of the big leagues live and free, looked up by hand. List one only when a source
 * says so for 2026/27 and `node scripts/check-radio.mts` heard it. Most streams are those of Atlas Radio.
 */
export interface MatchRadio {
  id: string;
  name: string;
  country: string;
  language: string;
  leagues: Big[];
  /** What it carries, in a few words. */
  what: string;
  /** Straight from the broadcaster. Without one, only its website is named. */
  stream?: string;
  site: string;
  source: string;
  /** Where another page than `source` proves it for a league. */
  proof?: Partial<Record<Big, string>>;
}

const SPAIN: Pick<MatchRadio, "country" | "language" | "leagues" | "source"> = { country: "ES", language: "Spanish", leagues: ["laliga", "uefa"], source: "https://radiodirecto.es/futbol" };

export const MATCH_RADIO: MatchRadio[] = [
  { id: "talksport", name: "talkSPORT", country: "GB", language: "English", leagues: ["premier-league", "efl"], what: "111 Premier League matches a season, and many of the Championship. Outside the United Kingdom and Ireland it sends another version, which may leave matches out", stream: "https://radio.talksport.com/stream", site: "https://talksport.com", source: "https://sports.yahoo.com/articles/listen-premier-league-2026-27-070000526.html", proof: { efl: "https://efl.com/news/2024/june/26/efl-renew-talksport-and-bbc-radio-rights-deal-to-maximise-broadcast-coverage-for-efl-clubs-and-competitions" } },
  { id: "bbc-5-live", name: "BBC Radio 5 Live", country: "GB", language: "English", leagues: ["premier-league"], what: "209 matches a season, only in the United Kingdom", site: "https://www.bbc.co.uk/sounds/play/live:bbc_radio_five_live", source: "https://sports.yahoo.com/articles/listen-premier-league-2026-27-070000526.html" },
  { id: "radio-maisha", name: "Radio Maisha", country: "KE", language: "Swahili", leagues: ["premier-league"], what: "Live matches, from the holder of the Kenyan radio rights", stream: "https://radiomaisha-atunwadigital.streamguys1.com/radiomaisha", site: "https://www.standardmedia.co.ke/radiomaisha", source: "https://www.standardmedia.co.ke/sports/article/2001555490/standard-group-launches-live-radio-commentary-of-epl" },
  { id: "spice-fm", name: "Spice FM", country: "KE", language: "English", leagues: ["premier-league"], what: "Live matches, from the holder of the Kenyan radio rights", stream: "https://spicefm-atunwadigital.streamguys1.com/spicefm", site: "https://www.standardmedia.co.ke/spicefm", source: "https://thekenyatimes.com/football/premier-league-2026-27-broadcast-guide-supersport-sky-sports-espn-and-global-options/" },
  { id: "berur-fm", name: "Berur FM", country: "KE", language: "Kalenjin", leagues: ["premier-league"], what: "Live matches, from the holder of the Kenyan radio rights", stream: "https://berurfm-atunwadigital.streamguys1.com/berurfm", site: "https://www.standardmedia.co.ke/berurfm", source: "https://www.standardmedia.co.ke/sports/article/2001555490/standard-group-launches-live-radio-commentary-of-epl" },
  { id: "cadena-ser", name: "Cadena SER", ...SPAIN, what: "Matches of every round, at weekends in Carrusel Deportivo", stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/CADENASER.mp3", site: "https://cadenaser.com" },
  { id: "cope", name: "COPE", ...SPAIN, what: "Matches of every round", stream: "https://net1-cope-rrcast.flumotion.com/cope/net1-low.mp3", site: "https://www.cope.es" },
  { id: "onda-cero", name: "Onda Cero", ...SPAIN, what: "Matches of every round", stream: "https://atres-live.ondacero.es/live/ondacero/bitrate_1.m3u8", site: "https://www.ondacero.es" },
  { id: "radio-marca", name: "Radio Marca", ...SPAIN, what: "Matches of every round, and sport all day", stream: "https://www.marca.com/radio/geoblock/getSrcApp.php?dial=Nacional&dist=radiomarcaweb", site: "https://www.marca.com/radio.html" },
  { id: "rai-radio-1", name: "Rai Radio 1", country: "IT", language: "Italian", leagues: ["serie-a"], what: "Tutto il calcio minuto per minuto, on Saturday and Sunday afternoons. This is Rai’s version for listeners abroad, which may leave matches out", stream: "https://icecdn-19d24861e90342cc8decb03c24c8a419.msvdn.net/icecastRelay/S16355530/Q4zh3NTu28Rx/icecast", site: "https://www.raiplaysound.it/radio1", source: "https://www.tuttoilcalcioblog.it/2026/08/tutto-il-calcio-2026-2027-n-01.html" },
  { id: "sportschau", name: "Sportschau", country: "DE", language: "German", leagues: ["bundesliga", "uefa"], what: "Every Bundesliga match, and those of German clubs in the Champions League, from ten minutes before the start. Some may be closed outside Germany", site: "https://www.sportschau.de/audio", source: "https://www.sportschau.de/fussball/bundesliga-und-2-bundesliga-live-bei-der-sportschau,how-to-audio-netcast-100.html" },
  { id: "bayern-1", name: "Bayern 1", country: "DE", language: "German", leagues: ["bundesliga"], what: "Heute im Stadion: the Saturday matches together from 15:05 to 18:00 in Germany", stream: "https://dispatcher.rndfnk.com/br/br1/obb/mp3/mid", site: "https://www.br.de/radio/bayern1", source: "https://www.phonostar.de/radio/bayern1/oberbayern/heute-im-stadion/s/4686" },
  { id: "wdr-2", name: "WDR 2", country: "DE", language: "German", leagues: ["bundesliga"], what: "The Saturday matches together, from 15:00 to 18:00 in Germany", stream: "https://wdr-wdr2-rheinland.icecastssl.wdr.de/wdr/wdr2/rheinland/mp3/128/stream.mp3", site: "https://www1.wdr.de/radio/wdr2", source: "https://www.ard-media.de/audio/werbeangebote/radio/nationalteilnational/ard-media-liga-live" },
  { id: "ndr-2", name: "NDR 2", country: "DE", language: "German", leagues: ["bundesliga"], what: "The Saturday matches together, from 15:00 to 18:00 in Germany", stream: "https://icecast.ndr.de/ndr/ndr2/niedersachsen/mp3/128/stream.mp3", site: "https://www.ndr.de/ndr2", source: "https://www.ard-media.de/audio/werbeangebote/radio/nationalteilnational/ard-media-liga-live" },
  { id: "rmc", name: "RMC", country: "FR", language: "French", leagues: ["ligue-1"], what: "Some matches, and talk all day", stream: "https://audio.bfmtv.com/rmcradio_128.mp3", site: "https://rmc.bfmtv.com", source: "https://www.radio.fr/sport/ligue-1" },
];
