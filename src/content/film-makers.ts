/**
 * Studios, producers and distributors with their official YouTube channels.
 *
 * Every channel was looked up on 27 December 2026 with YouTube's own service (scripts/find-film-makers.mts): by the link on
 * the owner's website where it has one, otherwise by name, with its age, size and videos checked. Never add one from
 * memory: @DisneyStudios, @MovieSphere and @PatheFilms, for example, belong to other people.
 *
 * Only owners: whoever made a film, or a distributor that sells it. Not fans, and not channels that collect films.
 */
export interface Maker {
  slug: string;
  name: string;
  channel: string;
  shows: "trailers" | "films" | "shorts";
  /** Cinema room for its films. */
  room?: string;
  /** Pages of 50 videos to look through. Default 1. */
  pages?: number;
}
const trailers = (slug: string, name: string, channel: string): Maker => ({ slug, name, channel, shows: "trailers" });
const films = (room: string, slug: string, name: string, channel: string, pages = 3): Maker => ({ slug, name, channel, shows: "films", room, pages });
const shorts = (slug: string, name: string, channel: string): Maker => ({ slug, name, channel, shows: "shorts", room: "shorts", pages: 2 });

export const MAKERS: Maker[] = [
  trailers("warner", "Warner Bros.", "UCjmJDM5pRKbUlVIzDYYWb6g"),
  trailers("universal", "Universal Pictures", "UCq0OueAsdxH6b8nyAspwViw"),
  trailers("sony", "Sony Pictures", "UCz97F7dMxBNOfGYu3rx8aCw"),
  trailers("paramount", "Paramount Pictures", "UCF9imwPMSGz4Vq1NiTWCC7g"),
  trailers("disney", "Disney", "UC_5niPa-d35gg88HaS7RrIw"),
  trailers("marvel", "Marvel", "UCvC4D8onUfXzvjTOM-dBfEA"),
  trailers("pixar", "Pixar", "UC_IRYSp4auq7hKLvziWVH6w"),
  trailers("20th-century", "20th Century Studios", "UC2-BeLxzUBSs0uSrmzWhJuQ"),
  trailers("star-wars", "Star Wars", "UCZGYJFUizSax-yElQaFDp5Q"),
  trailers("lionsgate", "Lionsgate", "UCJ6nMHaJPZvsJ-HmUmj1SeA"),
  trailers("a24", "A24", "UCuPivVjnfNo4mb3Oog_frZg"),
  trailers("neon", "NEON", "UCpy5dRhZd-JbZP4NsrnLt1w"),
  trailers("focus", "Focus Features", "UCU4SM3j_9TNWaSu8KdGV50g"),
  trailers("searchlight", "Searchlight Pictures", "UCor9rW6PgxSQ9vUPWQdnaYQ"),
  trailers("amazon-mgm", "Amazon MGM Studios", "UCf5CjDJvsFvtVIhkfmKAwAA"),
  trailers("netflix", "Netflix", "UCWOA1ZGywLbqmigxE4Qlvuw"),
  trailers("prime-video", "Prime Video", "UCQJWtTnAHhEG5w4uN0udnUQ"),
  trailers("apple-tv", "Apple TV", "UC1Myj674wRVXB9I4c6Hm5zA"),
  trailers("hbo-max", "HBO Max", "UCx-KWLTKlB83hDI6UKECtJQ"),
  trailers("illumination", "Illumination", "UCq7OHvWO6Z3u-LztFdrcU-g"),
  trailers("blumhouse", "Blumhouse", "UCCEfOHkckMXnoZQAjUZsMig"),
  trailers("bleecker-street", "Bleecker Street", "UCafnP6JPjVq8AahYaThUelg"),
  trailers("angel", "Angel Studios", "UCQIjTyWmLEdsfqMQay0yGMA"),
  trailers("gkids", "GKIDS", "UCb9ME2w6Y_4jChUVlWdltVg"),
  trailers("studiocanal", "STUDIOCANAL UK", "UCFSILgKCKo35QYGz8Kob51g"),
  trailers("gaumont", "Gaumont", "UCKnyzIyfL5Zj7cHhcC6bTyg"),
  trailers("constantin", "Constantin Film", "UC51KZjUZokzJfb08mzAGS2A"),
  trailers("yrf", "Yash Raj Films", "UCbTLwN10NoCU4WDzLf1JMOA"),
  trailers("dharma", "Dharma Productions", "UCKQKIY2YlI4L5QVg7hhfjrQ"),
  trailers("red-chillies", "Red Chillies Entertainment", "UCjJKg01HAP01xCLVhDmnLhw"),
  trailers("hombale", "Hombale Films", "UCarJoVXH0T2pdtcHBu9J8Bw"),
  trailers("mythri", "Mythri Movie Makers", "UCKZSn5C-RzrLjuWJF8wWiDw"),
  trailers("filmone", "FilmOne", "UCtaPTPWV07v_SQ4qcs_aAUw"),
  trailers("ster-kinekor", "Ster-Kinekor", "UCSgqIt8tLciU6l91D3GZgQQ"),

  films("world", "paramount-movies", "Paramount Movies", "UC9YHyj7QSkkSg2pjQ7M8Khg"),
  films("world", "warner-films", "Warner Bros. Entertainment", "UCgKkNPU2Ib7_TcyAl8M2S-w"),
  films("world", "popcornflix", "Popcornflix", "UCVFYikepF-avelvuIaQ_lHA"),
  films("world", "movie-central", "Movie Central", "UCGBzBkV-MinlBvHBzZawfLQ"),
  films("world", "filmrise", "FilmRise", "UC8IHAQMuiJdY6ALuhG7iU8Q"),
  films("world", "maverick", "Maverick Movies", "UC2u3R3pjOiPZu4LtTlKkxdw"),
  films("world", "indie-rights", "Indie Rights Movies", "UCJuyiB0GT9-q92gC_M3XLpg"),
  films("world", "shout", "Shout! Studios", "UCpHaAKu74UHvcYCi2g_PvBQ"),
  films("world", "kino-lorber", "Kino Lorber", "UCtlPYzQ188v4gHQ5VyikNiw"),
  films("world", "film-detective", "The Film Detective", "UCWNH6WeWgwMaWbO_5VfhiTQ"),
  films("world", "vision-films", "Vision Films", "UCum9i7xS1DBSOC_G13yxlBg"),
  films("world", "freestyle", "Freestyle Digital Media", "UCNMCL22y5uBb_RGkSdEKHJw"),
  films("world", "nfb", "National Film Board of Canada", "UCeihXBww7ckKsKDF3JX13gA"),
  films("korea", "korean-film-archive", "Korean Film Archive", "UCvH6u_Qzn5RQdz9W198umDw", 5),
  films("europe", "netzkino", "Netzkino", "UCGkHFrwE8KEuOHPVsIOskAg"),
  films("europe", "minerva", "Film&Clips by Minerva Pictures", "UCNT5YLfnn2cQGIxGw8iOxJQ"),
  films("india", "goldmines", "Goldmines", "UCyoXW-Dse7fURq30EWl_CUA"),
  films("india", "shemaroo", "Shemaroo Movies", "UCBOmfqgTZi7yDp4-3Lr_3lA"),
  films("india", "rajshri", "Rajshri", "UCEKWXRsfUHkan-D_ljU8Asw"),
  films("india", "ultra", "Ultra Movie Parlour", "UCYauDsl-rswjQGpA0_-Z9Pw"),
  films("india", "pen", "Pen Movies", "UC3ar28GS6o1p0m_wabfk2zw"),
  films("india", "nh-studioz", "NH Studioz", "UCxtwjNPrymSvS4UD_6HgcxQ"),
  films("india", "nfdc", "NFDC India", "UC_BcV2Da-TzBvFXWiSxUA1Q"),
  films("india", "svf", "SVF Movies", "UCXokGzAS1tSy5NJUpAigu_w"),
  films("nollywood", "apata", "APATATV+", "UC83tx3zGcvQ_rXzsZigTnEA"),
  films("nollywood", "ruth-kadiri", "Ruth Kadiri", "UCjcFNZE51DmSrGYBqixs0Ug"),
  films("nollywood", "omoni-oboli", "Omoni Oboli TV", "UCbvdwZvZgdl-pPyomEmaEfg"),
  films("nollywood", "uche-montana", "Uche Montana TV", "UCGRC6hm8mD8WqeY0auwrCrQ"),
  films("nollywood", "maurice-sam", "Maurice Sam TV", "UCThviXLHvH8VwqxQEa4vZaw"),
  films("nollywood", "nollywood-pictures", "Nollywood Pictures TV", "UCi8vPG6uMxIjoZMhLLX2BkQ"),
  films("nollywood", "sandra-okunzuwa", "Sandra Okunzuwa TV", "UCf6hnTFeMiX6FCwLEGDIjOw"),
  films("nollywood", "yorubahood", "Yorubahood", "UC3BYT_REpOi_DNhluVO2ndw"),
  shorts("omeleto", "Omeleto", "UCTMt7iMWa7jy0fNXIktwyLA"),
  shorts("dust", "DUST", "UC7sDT8jZ76VLV1u__krUutA"),
  shorts("alter", "ALTER", "UCMOB6uDg7e-h8OuCw8dK2_Q"),
  shorts("short-of-the-week", "Short of the Week", "UCyp-EzJrdTOd9uNPvmdst-w"),
  shorts("blender", "Blender Studio", "UCz75RVbH8q2jdBJ4SnwuZZQ"),
];
const bySlug = new Map(MAKERS.map((m) => [m.slug, m]));
export const getMaker = (slug: string) => bySlug.get(slug);

export interface Room {
  slug: string;
  name: string;
  lead: string;
}
export const ROOMS: Room[] = [
  { slug: "world", name: "World Cinema", lead: "Feature films from American and Canadian studios and distributors." },
  { slug: "nollywood", name: "Nollywood", lead: "Nigerian films from the producers and actors who made them." },
  { slug: "india", name: "Indian Cinema", lead: "Bollywood, films from the south and Bengal, from the companies that own them." },
  { slug: "korea", name: "Korean Classics", lead: "Restored films from the Korean Film Archive, most with English subtitles." },
  { slug: "europe", name: "European Cinema", lead: "Films from German and Italian distributors, often in those languages." },
  { slug: "shorts", name: "Short Films", lead: "Award-winning short films: drama, science fiction and horror." },
  { slug: "trailers", name: "Trailers", lead: "The newest trailers, one after the other, all day long." },
];
