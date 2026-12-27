/**
 * The competitions on Atlas TV, each with the official YouTube channel of the
 * league or federation that owns the rights, followed by broadcasters that
 * bought rights and show matches free on YouTube in the countries they serve.
 *
 * Every channel ID was read from the channel's own page on 26 and 27 December 2026.
 * Never add one from memory or by its handle: @CAF_Online and @EFL, for
 * example, belong to people who have nothing to do with those bodies.
 */
export type Group = "World" | "Europe" | "Africa" | "Americas" | "Asia and Oceania" | "Broadcasters";
export const GROUPS: Group[] = ["World", "Europe", "Africa", "Americas", "Asia and Oceania", "Broadcasters"];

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
  /** Never or hardly ever broadcasts matches, so the Worker does not ask for them. It may only send 50 requests at a time. */
  quiet?: true;
  /** Broadcasters only: the competitions they show. Their videos also appear on those pages. */
  covers?: string[];
  /** Broadcasters only: shows nothing but football, so titles need not name a competition. */
  footballOnly?: true;
  /** For channels that also show other things: only titles with this text count. */
  only?: string;
  /** Plans more broadcasts than the 15 that the feed shows, so the Worker asks YouTube's API for its list. */
  busy?: true;
  /** Posts whole matches as ordinary videos instead of broadcasts. */
  matchesAsVideos?: true;
  /** Competition code at football-data.org. */
  data?: string;
}

export const LEAGUES: League[] = [
  { slug: "fifa", name: "FIFA", group: "World", channel: "UCpcTrCXblq78GZrTUTLWeBw", site: "https://www.fifa.com",
    about: "The World Cup’s own channel: goals, films and whole matches from the men’s, women’s and youth tournaments." },
  { slug: "uefa", name: "UEFA", group: "Europe", channel: "UCyGa1YEx9ST66rYrJTGIKOw", site: "https://www.uefa.com", data: "CL",
    about: "European football’s governing body: Champions League moments, national teams and youth competitions." },
  { slug: "premier-league", name: "Premier League", group: "Europe", country: "GB", channel: "UCG5qGWdu8nIRZqJ_GgDwQ-w", quiet: true, site: "https://www.premierleague.com",
    fixtures: { file: "en.1", timeZone: "Europe/London" }, data: "PL",
    about: "England’s top division, with highlights from the clubs and broadcasters of nearly every match. Whole matches are free in only a few countries." },
  { slug: "womens-super-league", name: "Women’s Super League", group: "Europe", country: "GB", channel: "UCnQpt1UxLq00NFULxTDHMww", site: "https://www.wslfootball.com",
    about: "England’s top women’s division, and one of the most generous channels in football: it posts matches in full." },
  { slug: "fa-cup", name: "FA Cup", group: "Europe", country: "GB", channel: "UCChcWqwYXCEs657MQ00qVWA", site: "https://www.thefa.com",
    about: "The oldest cup competition in the world, from the first qualifying rounds in August to Wembley in May." },
  { slug: "efl", name: "English Football League", group: "Europe", country: "GB", channel: "UCCmo_NIuQR5eU4AvBa6sEQQ", quiet: true, site: "https://www.efl.com",
    fixtures: { file: "en.2", timeZone: "Europe/London" }, data: "ELC",
    about: "The Championship, League One and League Two: the 72 clubs below the Premier League." },
  { slug: "spfl", name: "Scottish Premiership", group: "Europe", country: "GB", channel: "UCakRszbIjjGYtFrDPeg5Ieg", quiet: true, site: "https://spfl.co.uk",
    about: "Celtic, Rangers, Hearts, Aberdeen and the rest of the Scottish league, with highlights and a weekly round-up." },
  { slug: "laliga", name: "LALIGA", group: "Europe", country: "ES", channel: "UCTv-XvfzLX3i4IGWAm4sbmA", quiet: true, site: "https://www.laliga.com",
    fixtures: { file: "es.1", timeZone: "Europe/Madrid" }, data: "PD",
    about: "Spain’s top division. The league’s channel is mostly in Spanish and strong on goals and long reviews." },
  { slug: "bundesliga", name: "Bundesliga", group: "Europe", country: "DE", channel: "UC6UL29enLNe4mqwTfAyeNuw", site: "https://www.bundesliga.com",
    fixtures: { file: "de.1", timeZone: "Europe/Berlin" }, data: "BL1", limited: true,
    about: "Germany’s top division, in English. Full matches are posted, but the league opens them in very few countries." },
  { slug: "dfb", name: "German federation (DFB)", group: "Europe", country: "DE", channel: "UCfMo0xj-sbdzHuzxvKdu1hw", site: "https://www.dfb.de",
    about: "Germany’s national teams, the DFB-Pokal, and youth cup matches." },
  { slug: "serie-a", name: "Serie A", group: "Europe", country: "IT", channel: "UCBJeMCIeLQos7wacox4hmLQ", quiet: true, site: "https://www.legaseriea.it",
    fixtures: { file: "it.1", timeZone: "Europe/Rome" }, data: "SA",
    about: "Italy’s top division. A busy channel: every goal of a player’s season, every touch of a performance." },
  { slug: "ligue-1", name: "Ligue 1", group: "Europe", country: "FR", channel: "UCQsH5XtIc9hONE1BQjucM0g", quiet: true, site: "https://ligue1.com",
    fixtures: { file: "fr.1", timeZone: "Europe/Paris" }, data: "FL1",
    about: "France’s top division, with player portraits and stories from the clubs." },
  { slug: "ekstraklasa", name: "Ekstraklasa", group: "Europe", country: "PL", channel: "UCdQmcmHM_sbhDvgKvzizOaQ", quiet: true, site: "https://ekstraklasa.org",
    about: "Poland’s top division, in Polish. The league says it posts a cut of every match each week." },
  { slug: "wales", name: "Cymru Premier", group: "Europe", country: "GB", channel: "UCi9fAWOeNd6fSA3jfsTXjNA", site: "https://sgorio.cymru",
    about: "Wales’s top division on Sgorio, the football programme of the Welsh broadcaster S4C. Live matches every week, with Welsh or English commentary." },
  { slug: "france-women", name: "Première Ligue (women)", group: "Europe", country: "FR", channel: "UCuxiacueNMDlnjIaqwzRh8A", site: "https://www.fff.fr",
    about: "France’s top women’s division, with PSG and Paris FC. Whole matches are posted as replays after each round." },
  { slug: "estonia", name: "Premium liiga", group: "Europe", country: "EE", channel: "UCHE5tCnFd9DTYA12YMUiO1A", site: "https://premiumliiga.ee",
    about: "Estonia’s top division broadcasts matches live. The season runs from March to November." },
  { slug: "lithuania", name: "TOPLYGA", group: "Europe", country: "LT", channel: "UCj7IRyLERIlYJINXjywbcXw", site: "https://toplyga.lt",
    about: "Lithuania’s top division, with live matches from March to November." },
  { slug: "azerbaijan", name: "Azerbaijan Premier League", group: "Europe", country: "AZ", channel: "UC3fevHX27306QOtD8FcLhYg", site: "https://pfl.az",
    about: "Qarabağ, Sabah, Neftçi and the rest of the league, with broadcasts of every round." },
  { slug: "georgia", name: "Erovnuli Liga", group: "Europe", country: "GE", channel: "UCgiYzhZ9cG24ODr3uHswxhw", site: "https://eliga.ge",
    about: "Georgia’s top division, broadcast live from March to December. Titles are in Georgian." },
  { slug: "armenia", name: "Armenian Premier League", group: "Europe", country: "AM", channel: "UChQOxD3_an012-oameGH8Iw", site: "https://www.ffa.am",
    about: "Noah, Ararat-Armenia, Pyunik and their rivals, with live matches of every round." },
  { slug: "kazakhstan", name: "Kazakhstan Premier League", group: "Europe", country: "KZ", channel: "UCrmOS0lofW29z3NprXXKmfQ", site: "https://kffleague.kz",
    about: "Astana, Aqtöbe, Ordabasy and the rest, live from March to November, with the national cup." },
  { slug: "belarus", name: "Belarusian football", group: "Europe", country: "BY", channel: "UCzZTOa7CVWGYjUh1G4if2AQ", site: "https://abff.by",
    about: "The Belarusian federation’s channel, with live matches of the league, the cup and the women’s game." },
  { slug: "serbia", name: "Serbian First League", group: "Europe", country: "RS", channel: "UCv9F1BP8qFQOHsB0C9axhsA", site: "https://prvaliga.rs",
    about: "Serbia’s second division, with live matches and a report of every game." },
  { slug: "turkey", name: "Turkish football (TFF)", group: "Europe", country: "TR", channel: "UCVoNfzLtczc_TV8-xKjcmKg", site: "https://www.tff.org",
    about: "The Turkish federation broadcasts the women’s Süper Lig. Matches of the men’s league come from broadcasters." },
  { slug: "hungary", name: "Hungarian football (MLSZ)", group: "Europe", country: "HU", channel: "UCwEejTLJklgxrlWce44tL9w", site: "https://www.mlsz.hu",
    about: "Reports from Hungary’s top division, and live youth internationals." },
  { slug: "laliga-2", name: "LALIGA HYPERMOTION", group: "Europe", country: "ES", channel: "UCs3Gqvp1tO-nK-XNzFlopsg", site: "https://www.laliga.com", quiet: true,
    about: "Spain’s second division, with highlights of the matches and all the goals of each round." },
  { slug: "ligue-2", name: "Ligue 2", group: "Europe", country: "FR", channel: "UCvahPKdJhfMHDN0PbJ3nSNg", site: "https://www.ligue2.fr", quiet: true,
    about: "France’s second division, with all the goals of each round." },
  { slug: "portugal", name: "Liga Portugal", group: "Europe", country: "PT", channel: "UCuIlu5oGIj1RzHOYmeSV5Eg", site: "https://www.ligaportugal.pt", quiet: true,
    about: "Benfica, Porto, Sporting and the rest: goals and saves of every round, from the league’s video partner VSPORTS." },
  { slug: "belgium", name: "Belgian Pro League", group: "Europe", country: "BE", channel: "UCZYeLruZnUvYvO6QRTiy88Q", site: "https://www.proleague.be", quiet: true,
    about: "All the goals of each round of the men’s and women’s leagues." },
  { slug: "czechia", name: "Chance Liga", group: "Europe", country: "CZ", channel: "UC88hh03v2urBaf6caOnh6Bw", site: "https://www.chanceliga.cz", quiet: true,
    about: "Slavia, Sparta, Plzeň and the rest of the Czech top division, with highlights of every match." },
  { slug: "austria", name: "Austrian Bundesliga", group: "Europe", country: "AT", channel: "UC87n-RtXJeQJUUZt2gH_qsw", site: "https://www.bundesliga.at", quiet: true,
    about: "Salzburg, Sturm, Rapid and the others, with goals and highlights in German." },
  { slug: "slovenia", name: "Slovenian PrvaLiga", group: "Europe", country: "SI", channel: "UC9BZ_ffTptv0bYEInDyYDwA", site: "https://www.prvaliga.si", quiet: true,
    about: "Olimpija, Maribor, Celje and their rivals, with highlights of every match." },
  { slug: "wsl-2", name: "Women’s Super League 2", group: "Europe", country: "GB", channel: "UCFEXRjB0HzoScUjQEwTh8Ng", site: "https://www.wslfootball.com",
    about: "England’s second women’s division broadcasts every round live and leaves the whole matches up." },
  { slug: "national-league", name: "National League", group: "Europe", country: "GB", channel: "UC4_ld7XHGfCn4nle7-ctfTA", site: "https://www.thenationalleague.org.uk",
    about: "England’s fifth tier. Its cup matches against Premier League under-21 teams are shown live in autumn." },
  { slug: "spain", name: "Spanish football (RFEF)", group: "Europe", country: "ES", channel: "UCQBxzdEPXjy05MtpfbdtMxQ", site: "https://rfef.es",
    about: "The Spanish federation: live matches of the women’s and youth cups, and the draws." },
  { slug: "malta", name: "Maltese football", group: "Europe", country: "MT", channel: "UCkHTEcxO8F7NIvPWlx5XYQA", site: "https://www.mfa.com.mt",
    about: "The Malta Football Association broadcasts the women’s league live." },
  { slug: "caf", name: "African football (CAF)", group: "Africa", channel: "UCr5K057x3mHroPHsNk9OiwA", site: "https://www.cafonline.com",
    about: "The Confederation of African Football: club competition highlights, and broadcasts of beach, youth and school tournaments." },
  { slug: "kenya", name: "Kenyan football (FKF)", group: "Africa", country: "KE", channel: "UC1ftALcyqQ5zRLMqfOvM5Uw", site: "https://footballkenya.org",
    about: "The Football Kenya Federation: the National Super League, the Women’s Premier League and the national teams." },
  { slug: "morocco", name: "Botola Pro", group: "Africa", country: "MA", channel: "UCRN5ho3UGhUi7ZCBe2G2f2w", site: "https://frmf.ma", only: "البطولة الاحترافية",
    about: "Morocco’s top division, live on the channel of the national sports broadcaster Arryadia. Commentary and titles are in Arabic." },
  { slug: "ghana", name: "Ghana Premier League", group: "Africa", country: "GH", channel: "UCQjZJpb2SI9P-UZar_OJHDw", site: "https://www.ghanafa.org",
    about: "Hearts of Oak, Asante Kotoko and their rivals, live on the league’s own channel." },
  { slug: "cosafa", name: "COSAFA", group: "Africa", channel: "UC85JJ_OjrdXOSTEmZnr62Sw", site: "https://cosafa.com",
    about: "Tournaments of the national teams of southern Africa, broadcast live." },
  { slug: "concacaf", name: "Concacaf", group: "Americas", channel: "UCqn7r-so0mBLaJTtTms9dAQ", site: "https://www.concacaf.com",
    about: "North and Central America and the Caribbean, with the Champions Cup and the national teams." },
  { slug: "conmebol", name: "CONMEBOL", group: "Americas", channel: "UCzU8-lZlRfkV3nj0RzAZdrQ", site: "https://www.conmebol.com",
    about: "South American football’s confederation: national teams, youth tournaments and archive, in Spanish." },
  { slug: "libertadores", name: "Copa Libertadores", group: "Americas", channel: "UClgFf9mS1mZI2D_vo-ZTpmQ", site: "https://www.conmebol.com",
    about: "South America’s club championship, with films of past campaigns and beach football broadcasts." },
  { slug: "brazil", name: "Brazilian football (CBF)", group: "Americas", country: "BR", channel: "UCdQuDaRww5NkKpQQ1BJBWww", quiet: true, site: "https://www.cbf.com.br", data: "BSA",
    about: "The Brazilian federation: the Seleção, live press conferences and the national competitions, in Portuguese." },
  { slug: "argentina", name: "Liga Profesional Argentina", group: "Americas", country: "AR", channel: "UCJmCVoUfCBQb9lcfXIS8nXQ", site: "https://www.ligaprofesional.ar",
    about: "Argentina’s top division, its reserve league and shows about both, in Spanish." },
  { slug: "liga-mx", name: "Liga MX", group: "Americas", country: "MX", channel: "UCq8BPLXtFeiSFOvmJrknWGg", site: "https://ligamx.net",
    about: "Mexico’s top division and the Expansión league, with films from inside the dressing rooms." },
  { slug: "mls", name: "Major League Soccer", group: "Americas", country: "US", channel: "UCSZbXT5TLLW_i-5W8FZpFsg", quiet: true, site: "https://www.mlssoccer.com",
    about: "The top division of the United States and Canada: highlights and documentaries from the clubs." },
  { slug: "nwsl", name: "NWSL", group: "Americas", country: "US", channel: "UCL4xu08EDu0ZFZsBJUB0chw", site: "https://www.nwslsoccer.com",
    about: "The top women’s league of the United States, with the best of every season." },
  { slug: "usl", name: "United Soccer League", group: "Americas", country: "US", channel: "UCBhFPYpX9WBxYRMGzqLjoMA", site: "https://www.uslsoccer.com",
    about: "The leagues below MLS, among them the USL Championship and League One." },
  { slug: "canada", name: "Canadian Premier League", group: "Americas", country: "CA", channel: "UCySfe9Xs9ynPUHR2-bfT-gg", quiet: true, site: "https://canpl.ca",
    about: "Canada’s own top division: match highlights, interviews and awards." },
  { slug: "costa-rica", name: "Primera División de Costa Rica", group: "Americas", country: "CR", channel: "UCAb1ZnVRP06U1iNEgN4POXw", site: "https://www.unafut.com",
    about: "Saprissa, Alajuelense, Herediano and the rest, from the league’s broadcaster FUTV, in Spanish." },
  { slug: "paulistao", name: "Paulistão and Copinha", group: "Americas", country: "BR", channel: "UCaf4uhI8ItLyM_6kZ5I5Zdw", site: "https://www.futebolpaulista.com.br", busy: true,
    about: "Football from São Paulo. In January the channel shows the Copinha, Brazil’s biggest youth cup, with many live matches a day." },
  { slug: "liga-mx-femenil", name: "Liga MX Femenil", group: "Americas", country: "MX", channel: "UCxRPBo4Gtdj_DNhR_BPrC3Q", site: "https://ligamx.net",
    about: "Mexico’s top women’s division, with live matches in Spanish." },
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
  { slug: "jordan", name: "Jordanian Pro League", group: "Asia and Oceania", country: "JO", channel: "UCmXLDU8dDuHqZLRoIGVd6qg", site: "https://www.jfa.jo",
    about: "The Jordan Football Association broadcasts the men’s and women’s leagues live, in Arabic." },
  { slug: "bahrain", name: "Bahraini Premier League", group: "Asia and Oceania", country: "BH", channel: "UCIbxKjzS-oqE1NdPXAzN-Ew", site: "https://www.bfa.bh",
    about: "Al-Muharraq, Al-Riffa, Al-Ahli and the rest, live from the Bahrain Football Association." },
  { slug: "uzbekistan", name: "Uzbek football (PFL)", group: "Asia and Oceania", country: "UZ", channel: "UCX3bgh9TKwq6dv3vE5jYR3w", site: "https://pfl.uz",
    about: "The Uzbek professional league, with live league and cup matches from March to December." },
  { slug: "bangladesh", name: "Bangladesh Football League", group: "Asia and Oceania", country: "BD", channel: "UC1qkaS0OMSN7gb1RJLVL5Bg", site: "https://bff.com.bd",
    about: "Bashundhara Kings, Abahani, Mohammedan and the others, live from the Bangladesh Football Federation." },
  { slug: "india-national", name: "Indian football (AIFF)", group: "Asia and Oceania", country: "IN", channel: "UCjiPxzIyNtfQ2HZZ1eVjZlg", site: "https://www.the-aiff.com",
    about: "The Indian federation broadcasts the Indian Women’s League and its other competitions live." },
  { slug: "indonesia", name: "Indonesian football (I.League)", group: "Asia and Oceania", country: "ID", channel: "UCyJejTAHiCrIRqWmFrbgQfQ", site: "https://ileague.id",
    about: "Live matches of the Liga Nusantara, and news of the Super League." },
  { slug: "philippines", name: "Philippines Football League", group: "Asia and Oceania", country: "PH", channel: "UCewlC5rcsENhcjnrsfvIpaw", site: "https://pff.org.ph",
    about: "The top division of the Philippines, with live matches of every round." },
  { slug: "cambodia", name: "Cambodian Premier League", group: "Asia and Oceania", country: "KH", channel: "UCS0zvuP4Atcxu5CuvdVVI8g", site: "https://www.facebook.com/BTVSports", only: "FC",
    about: "Phnom Penh Crown, Boeung Ket and the rest, live from the broadcaster Bayon TV." },
  { slug: "myanmar", name: "Myanmar football (M.League)", group: "Asia and Oceania", country: "MM", channel: "UCNOhyjAyC0lCrwPy_BDk9xQ", site: "https://themnl.com",
    about: "Live matches of Myanmar’s leagues, cups and women’s league." },
  { slug: "sportytv", name: "SportyTV", group: "Broadcasters", channel: "UCwu87p766uwEyzG1p8dEMlg", site: "https://sporty.com", limited: true,
    covers: ["efl", "serie-a", "laliga", "premier-league", "uefa", "saudi-pro-league"],
    about: "A free sports broadcaster for Africa. It shows English Championship matches live, with Serie A and women’s Champions League programmes." },
  { slug: "livemodetv", name: "LiveModeTV", group: "Broadcasters", country: "PT", channel: "UCrYhacSar0c5Oq_Qdl3SH-g", site: "https://www.youtube.com/@LiveModeTV_PT", limited: true,
    covers: ["premier-league", "uefa", "portugal"],
    about: "A Portuguese broadcaster that shows Premier League matches live and in full on YouTube." },
  { slug: "dazn-football", name: "DAZN Football", group: "Broadcasters", channel: "UCSZ21xyG8w_33KriMM69IxQ", site: "https://www.dazn.com", limited: true, footballOnly: true,
    covers: ["serie-a"],
    about: "DAZN’s football channel. It has shown Serie A matches live and in full, and posts highlights of England’s National League." },
  { slug: "setanta", name: "Setanta Sports Football", group: "Broadcasters", channel: "UCRoKzN3kelfU_hvfvT6XgNA", site: "https://setantasports.com", limited: true, footballOnly: true,
    covers: ["premier-league", "laliga", "bundesliga", "serie-a", "ligue-1"],
    about: "A broadcaster for Eastern Europe and Central Asia that shows some LALIGA and other matches live. Titles are mostly in Russian and Georgian." },
  { slug: "cazetv", name: "CazéTV", group: "Broadcasters", country: "BR", channel: "UCZiYbVptd3PVPf4f6eR6UaQ", site: "https://www.youtube.com/@CazeTV", limited: true,
    covers: ["laliga", "ligue-1", "premier-league", "bundesliga", "serie-a", "uefa", "brazil"],
    about: "Brazil’s biggest free sports channel, with LALIGA, Ligue 1 and other European matches live in Portuguese." },
  { slug: "canal-goat", name: "Canal GOAT", group: "Broadcasters", country: "BR", channel: "UC_oToDrJ6uca7d1dFVBmLtg", site: "https://canalgoat.com.br", limited: true,
    covers: ["bundesliga", "saudi-pro-league", "brazil"],
    about: "A Brazilian channel with the Bundesliga, the Saudi league and Brazilian football." },
  { slug: "romariotv", name: "RomárioTV", group: "Broadcasters", country: "BR", channel: "UCDUmY6hhe6qOzf_syVE-8Gg", site: "https://www.youtube.com/@RomarioTVoficial", limited: true,
    covers: ["bundesliga"],
    about: "The channel of the World Cup winner Romário, with matches of the Bundesliga and its second division." },
  { slug: "sky-sport-de", name: "Sky Sport Germany", group: "Broadcasters", country: "DE", channel: "UCuOwl-VgqBHOzR8hWnonBcA", site: "https://sport.sky.de", limited: true,
    covers: ["premier-league", "bundesliga", "efl", "dfb"],
    about: "Highlights in German, and now and then a whole match of the English Championship." },
  { slug: "bein-usa", name: "beIN SPORTS USA", group: "Broadcasters", country: "US", channel: "UC0YatYmg5JRYzXJPxIdRd8g", site: "https://www.beinsports.com/us", limited: true, matchesAsVideos: true,
    covers: ["turkey", "libertadores", "conmebol"],
    about: "Whole matches of the Turkish Süper Lig, in English and Spanish, and goals from South America." },
  { slug: "tnt-sports", name: "TNT Sports Football", group: "Broadcasters", country: "GB", channel: "UC4i_9WvfPRTuRWEaWyfKuFw", site: "https://www.tntsports.co.uk", limited: true, quiet: true,
    covers: ["premier-league", "uefa", "fa-cup"],
    about: "Premier League, Champions League and FA Cup highlights from the British broadcaster." },
  { slug: "dazn-portugal", name: "DAZN Portugal", group: "Broadcasters", country: "PT", channel: "UC1pS02BkdhdCAlzKjcZTksQ", site: "https://www.dazn.com", limited: true, quiet: true,
    covers: ["premier-league", "laliga", "bundesliga", "ligue-1"],
    about: "Highlights of Premier League, LALIGA and Bundesliga matches, in Portuguese." },
  { slug: "cbs-golazo", name: "CBS Sports Golazo", group: "Broadcasters", country: "US", channel: "UCET00YnetHT7tOpu12v8jxg", site: "https://www.cbssports.com/soccer", limited: true, quiet: true,
    covers: ["uefa", "serie-a", "efl", "spfl"],
    about: "Extended highlights from the Champions League, Serie A and the English Football League." },
  { slug: "sportynet", name: "SportyNet", group: "Broadcasters", country: "BR", channel: "UCMcc9elPZGpg6eU4i3YaCpA", site: "https://www.youtube.com/@SportyNetBrasil", limited: true,
    covers: ["laliga", "serie-a", "bundesliga"],
    about: "A free Brazilian sports channel that shows matches of LALIGA, Serie A and the Bundesliga live, in Portuguese." },
  { slug: "nbc-sports", name: "NBC Sports", group: "Broadcasters", country: "US", channel: "UCqZQlzSHbVJrwrn5XvzrzcA", site: "https://www.nbcsports.com/soccer/premier-league", limited: true, quiet: true,
    covers: ["premier-league"],
    about: "Highlights of every Premier League match for the United States, minutes after the end." },
  { slug: "sky-sports-pl", name: "Sky Sports Premier League", group: "Broadcasters", country: "GB", channel: "UCNAf1k0yIjyGu3k9BwAg3lg", site: "https://www.skysports.com/premier-league", limited: true, quiet: true,
    covers: ["premier-league"],
    about: "Premier League highlights from the British broadcaster, on the evening of the match." },
  { slug: "stan-sport", name: "Stan Sport Football", group: "Broadcasters", country: "AU", channel: "UC0jPwNs4B7yJySNewHan5hQ", site: "https://www.stan.com.au/football", limited: true, quiet: true,
    covers: ["premier-league"],
    about: "Highlights of every Premier League match for Australia." },
  { slug: "dazn-futbol", name: "DAZN Fútbol", group: "Broadcasters", country: "ES", channel: "UCz9FiMLz6SOgR_4VEFvjeIA", site: "https://www.dazn.com/es-ES", limited: true, quiet: true,
    covers: ["premier-league", "laliga", "serie-a"],
    about: "Highlights of Premier League, LALIGA and Serie A matches for Spain." },
  { slug: "dazn-fussball", name: "DAZN Fußball", group: "Broadcasters", country: "DE", channel: "UClBFnQJMlinWDCvfSXj60CA", site: "https://www.dazn.com/de-DE", limited: true, quiet: true,
    covers: ["laliga", "serie-a"],
    about: "Highlights of LALIGA and Serie A matches, in German." },
  { slug: "sky-sport-it", name: "Sky Sport Italy", group: "Broadcasters", country: "IT", channel: "UCAvNr5DMVncoJnJAotXOjOQ", site: "https://sport.sky.it", limited: true, quiet: true,
    covers: ["premier-league"],
    about: "Goals and highlights of Premier League matches, in Italian." },
  { slug: "canal-sport", name: "CANAL+ Sport", group: "Broadcasters", country: "FR", channel: "UC8ggH3zU61XO0nMskSQwZdA", site: "https://www.canalplus.com/sport", limited: true, quiet: true,
    covers: ["premier-league", "uefa"],
    about: "The big matches of the Premier League and the Champions League in short, in French." },
  { slug: "bein-australia", name: "beIN SPORTS Australia", group: "Broadcasters", country: "AU", channel: "UCsY7UM8d2sGHhWP_nj7WYjQ", site: "https://www.beinsports.com/en-au", limited: true, quiet: true,
    covers: ["efl", "spfl"],
    about: "Highlights of the English Football League and the Scottish Premiership for Australia." },
];

const bySlug = new Map(LEAGUES.map((l) => [l.slug, l]));
/** Leagues and federations, without the broadcasters. */
export const COMPETITIONS = LEAGUES.filter((l) => l.group !== "Broadcasters");
export const BROADCASTERS = LEAGUES.filter((l) => l.group === "Broadcasters");
export const broadcastersOf = (slug: string): League[] => BROADCASTERS.filter((b) => b.covers?.includes(slug));

export const getLeague = (slug: string): League | undefined => bySlug.get(slug);
