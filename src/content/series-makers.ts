/**
 * Broadcasters and producers that put whole series on their own YouTube channels.
 *
 * Every channel was looked up on 27 December 2026 with YouTube's own service (scripts/find-film-makers.mts): by the link
 * on the owner's website where it has one, otherwise by name, size and videos. Never add one from memory: @StarTV,
 * @DMCDrama and @TotallySpies, for example, belong to other people.
 */
export interface SeriesMaker {
  slug: string;
  name: string;
  channel: string;
  /** Slug in REGIONS_OF_SERIES. */
  from: string;
  /** Its episodes carry no numbers. */
  loose?: true;
}
const m = (from: string, slug: string, name: string, channel: string, loose?: true): SeriesMaker => ({ slug, name, channel, from, ...(loose && { loose }) });

export const SERIES_MAKERS: SeriesMaker[] = [
  m("pakistan", "hum-tv", "HUM TV", "UCEeEQxm6qc_qaTE7qTV5aLQ"),
  m("pakistan", "ary-digital", "ARY Digital", "UC4JCksJF76g_MdzPVBJoC3Q"),
  m("pakistan", "har-pal-geo", "Har Pal Geo", "UCe9JSDmyqNgA_l2BzGHq1Ug"),
  m("india", "sony-sab", "Sony SAB", "UC6-F5tO8uklgE9Zy8IvbdFw"),
  m("india", "sony-tv", "Sony Entertainment Television", "UCpEhnqL0y41EpW2TvWAHD7Q"),
  m("india", "zee-tv", "Zee TV", "UCppHT7SZKKvar4Oc9J4oljQ"),
  m("india", "colors-tv", "Colors TV", "UC55IWqFLDH1Xp7iu1_xknRA"),
  m("india", "dangal-tv", "Dangal TV", "UCNzmmbXIbMzlqE8nD1PBXfg"),
  m("india", "shemaroo-tv", "Shemaroo TV", "UC5crEdQIbHcsVwOILpJrXHQ"),
  m("india", "ultra-series", "Ultra TV Series", "UCHRKeZyKs_eycj9RD6Sm3rw"),
  m("india", "tvf", "The Viral Fever", "UCNJcSUSzUeFm8W9P7UUlSeQ"),
  m("india", "dice-media", "Dice Media", "UCC89oVFqenaffhBoyqxd6qw"),
  m("southeast-asia", "gma", "GMA Network", "UCKL5hAuzgFQsyrsQKgU0Qng"),
  m("southeast-asia", "gma-public-affairs", "GMA Public Affairs", "UCj5RwDivLksanrNvkW0FB4w"),
  m("southeast-asia", "abs-cbn", "ABS-CBN Entertainment", "UCstEtN0pgOmCf02EdXsGChw"),
  m("southeast-asia", "tv5", "TV5 Philippines", "UCiFx0kZFjR29u0uJxTSq5MQ"),
  m("southeast-asia", "ch3-thailand", "Ch3 Thailand", "UC48h7Dst_hX82HxOf3xJw_w"),
  m("southeast-asia", "astro", "Astro Gempak", "UCfztuMBrL9F-KqLZk_SY9TA"),
  m("southeast-asia", "mediacorp", "Mediacorp Drama", "UCnUQ8urh9t0vlHluTJdVLTg"),
  m("china-korea", "iqiyi", "iQIYI", "UCUhpu5MJQ_bjPkXO00jyxsw"),
  m("china-korea", "wetv", "WeTV", "UCiu3bj4rR8KOYcUA4KNkOAA"),
  m("china-korea", "youku", "YOUKU", "UCI70JGG0hJS306Q-hGWfB7Q"),
  m("china-korea", "mango-tv", "Mango TV", "UC1pHFqCMAIHP8gr4lYGtNLA"),
  m("china-korea", "kbs-world", "KBS World", "UC5BMQOsAB8hKUyHu9KI6yig"),
  m("china-korea", "sbs-drama", "SBS Drama", "UC6erIDuvbOaAO-OT5rB2Xew"),
  m("china-korea", "kbs-classic", "KBS Drama Classic", "UCn0nlepACCBD6rxj-GUwn5A"),
  m("turkey", "trt-1", "TRT 1", "UCvFudBDDILdDljN4VIZ4Msw"),
  m("turkey", "kanal-d", "Kanal D", "UCFoe1tg8MuHjRzmqXtV816A"),
  m("turkey", "kanal-7", "Kanal 7", "UC0eqqV7viCLfcT39SphmHBQ"),
  m("turkey", "atv", "atv", "UCUVZ7T_kwkxDOGFcDlFI-hg"),
  m("turkey", "show-tv", "Show TV", "UC9JMe_We017gYrRc7kZHgmg"),
  m("turkey", "star-tv", "Star TV", "UCsFINj3y7SjBaeUxiSdRjlA"),
  m("arab-africa", "mbc", "MBC Group", "UCy2CIDKYZqqbeJ0NHNcJ9sQ"),
  m("arab-africa", "mbc-drama", "MBC Drama", "UCBAEVMr0li9YYF8IwZHfusw"),
  m("arab-africa", "ndani", "NdaniTV", "UCx2qMIoQIchX9o5x38hf1Bw"),
  m("arab-africa", "evenprod", "EvenProd", "UCKKbOgsOxOT83r1TdfjMaYg"),
  m("latin", "caracol", "Caracol Televisión", "UCcpE1fmG2qBZatj28bak2ng"),
  m("latin", "rcn", "Canal RCN", "UCSCAJJ1RJ4rfRTVW4gjYTpQ"),
  m("latin", "las-estrellas", "Las Estrellas", "UCZGYvP6WnVWGM5F0QEAyoyg"),
  m("latin", "telemundo", "Telemundo", "UCajrNVKvG2xVlVcSr3GcsDA"),
  m("latin", "venevision", "Venevisión", "UCKzo7oVJPgzN7FVRHo0WC-Q"),
  m("latin", "porta-dos-fundos", "Porta dos Fundos", "UCEWHPFNilsT0IfQfutVzsag"),
  m("english", "filmrise-tv", "FilmRise Television", "UCVVXDVee0JZ2dlPYtpdTZVg"),
  m("english", "filmrise-crime", "FilmRise True Crime", "UCU4BHh9Dwfd7-I_xTZ5037Q"),
  m("english", "nosey", "Nosey", "UCFhu-4h07zEuIjm3ti69Dug"),
  m("english", "taskmaster", "Taskmaster", "UCT5C7yaO3RVuOgwP8JVAujQ"),
  m("english", "mr-bean", "Mr Bean", "UCkAGrHCLFmlK3H2kd6isipg", true),
  m("kids", "masha", "Masha and the Bear", "UCu59yAFE8fM0sVNTipR4edw", true),
  m("kids", "pocoyo", "Pocoyo", "UCdknlZNiH-2VWrvjXkx9dJA", true),
  m("kids", "pingu", "Pingu", "UCM88mtSE0zRTn5ae4EbYcuw", true),
  m("kids", "thomas", "Thomas & Friends", "UC0qrcKuayvbMtPj-WXNFylA", true),
  m("kids", "peppa-pig", "Peppa Pig", "UCAOtE1V7Ots4DjM8JLlrYgg", true),
  m("kids", "bluey", "Bluey", "UCVzLLZkDuFGAE2BGdBuBNBg", true),
  m("kids", "pokemon", "Pokémon", "UCFctpiB_Hnlk3ejWfHqSm6Q", true),
  m("kids", "beyblade", "Beyblade", "UCktgoAFaL39_rYfiMZiD9jw", true),
  m("kids", "gundam", "Gundam", "UCejtUitnpnf8Be-v5NuDSLw"),
  m("kids", "soyuzmultfilm", "Soyuzmultfilm", "UCHS2LM1n3f5cyL-ebgkqyLw", true),
];
/**
 * Owners with whole series on Dailymotion as well: accounts that Dailymotion itself has checked. Its player may be used
 * for nothing on a site that earns nothing. Before there are ads next to it, Dailymotion has to agree in writing.
 */
export const ON_DAILYMOTION: { slug: string; user: string; name?: string; from?: string }[] = [
  { slug: "ary-digital", user: "arydigitalofficial" },
  { slug: "har-pal-geo", user: "GeoTV" },
  { slug: "express", user: "expressentertainment", name: "Express Entertainment", from: "pakistan" },
  { slug: "gma", user: "gmanetwork" },
  { slug: "gma-public-affairs", user: "gmapublicaffairs" },
  { slug: "trt-1", user: "trt1" },
  { slug: "show-tv", user: "showtv" },
  { slug: "kanal-7", user: "kanal7" },
  { slug: "canal-13", user: "El13cl", name: "Canal 13", from: "latin" },
  { slug: "caracol", user: "caracoltv" },
];
const bySlug = new Map<string, Pick<SeriesMaker, "slug" | "name" | "from">>([
  ...ON_DAILYMOTION.flatMap((o) => (o.name && o.from ? [[o.slug, { slug: o.slug, name: o.name, from: o.from }] as const] : [])),
  ...SERIES_MAKERS.map((x) => [x.slug, x] as const),
]);
export const getSeriesMaker = (slug: string) => bySlug.get(slug);

export const SERIES_FROM: { slug: string; name: string }[] = [
  { slug: "english", name: "English" },
  { slug: "pakistan", name: "Pakistan" },
  { slug: "india", name: "India" },
  { slug: "china-korea", name: "China and Korea" },
  { slug: "southeast-asia", name: "Philippines and Southeast Asia" },
  { slug: "turkey", name: "Turkey" },
  { slug: "latin", name: "Latin America" },
  { slug: "arab-africa", name: "Arab world and Africa" },
  { slug: "kids", name: "Kids and animation" },
];
