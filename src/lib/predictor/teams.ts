/** Everyday names of clubs. The first is shown, the others are understood on the jackpot sheet. */
const NAMES: Record<string, string> = {
  "Brighton & Hove Albion FC": "Brighton", "Manchester City FC": "Man City|Manchester City", "Manchester United FC": "Man United|Manchester United|Man Utd",
  "Newcastle United FC": "Newcastle", "Nottingham Forest FC": "Nott’m Forest|Nottingham Forest|Nottingham|Forest", "Tottenham Hotspur FC": "Tottenham|Spurs",
  "West Ham United FC": "West Ham", "Wolverhampton Wanderers FC": "Wolves|Wolverhampton", "Leeds United FC": "Leeds", "Leicester City FC": "Leicester",
  "Ipswich Town FC": "Ipswich", "Coventry City FC": "Coventry", "Hull City AFC": "Hull City|Hull", "Birmingham City FC": "Birmingham", "Blackburn Rovers FC": "Blackburn",
  "Bolton Wanderers FC": "Bolton", "Cardiff City FC": "Cardiff", "Charlton Athletic FC": "Charlton", "Derby County FC": "Derby", "Lincoln City FC": "Lincoln",
  "Luton Town FC": "Luton", "Norwich City FC": "Norwich", "Oxford United FC": "Oxford", "Plymouth Argyle FC": "Plymouth", "Preston North End FC": "Preston",
  "Queens Park Rangers FC": "QPR|Queens Park Rangers", "Sheffield United FC": "Sheffield United|Sheffield Utd|Sheff Utd", "Sheffield Wednesday FC": "Sheffield Wednesday|Sheffield Wed|Sheff Wed",
  "Stoke City FC": "Stoke", "Swansea City AFC": "Swansea", "West Bromwich Albion FC": "West Brom",
  "Athletic Club": "Athletic Club|Athletic Bilbao|Ath Bilbao|Bilbao", "Club Atlético de Madrid": "Atlético Madrid|Atl Madrid|Atletico", "Deportivo Alavés": "Alavés",
  "RC Celta de Vigo": "Celta Vigo|Celta", "RC Deportivo La Coruña": "Deportivo La Coruña|La Coruna|Deportivo", "RCD Espanyol de Barcelona": "Espanyol",
  "FC Barcelona": "Barcelona|Barca", "Rayo Vallecano de Madrid": "Rayo Vallecano", "Real Betis Balompié": "Real Betis|Betis", "Real Racing Club de Santander": "Racing Santander|Santander|Racing",
  "Real Sociedad de Fútbol": "Real Sociedad|Sociedad", "Real Valladolid CF": "Valladolid", "UD Las Palmas": "Las Palmas", "Levante UD": "Levante",
  "1. FC Heidenheim 1846": "Heidenheim", "1. FC Köln": "Köln|Cologne|FC Koln", "1. FC Union Berlin": "Union Berlin", "1. FSV Mainz 05": "Mainz", "Bayer 04 Leverkusen": "Leverkusen|Bayer Leverkusen",
  "Borussia Dortmund": "Dortmund|BVB", "Borussia Mönchengladbach": "Mönchengladbach|Gladbach|Monchengladbach|B Monchengladbach|M'gladbach", "Eintracht Frankfurt": "Frankfurt",
  "FC Bayern München": "Bayern|Bayern Munich|Bayern Munchen", "FC Schalke 04": "Schalke", "FC St. Pauli 1910": "St. Pauli", "Hamburger SV": "Hamburg|HSV", "RB Leipzig": "Leipzig",
  "SC Paderborn 07": "Paderborn", "SV 07 Elversberg": "Elversberg", "SV Werder Bremen": "Bremen|Werder", "TSG 1899 Hoffenheim": "Hoffenheim", "VfL Bochum 1848": "Bochum", "Holstein Kiel": "Kiel",
  "AC Pisa 1909": "Pisa", "Bologna FC 1909": "Bologna", "Como 1907": "Como", "FC Internazionale Milano": "Inter|Inter Milan|Internazionale", "AC Milan": "Milan", "Hellas Verona FC": "Verona",
  "Parma Calcio 1913": "Parma", "US Sassuolo Calcio": "Sassuolo",
  "AS Monaco FC": "Monaco", "AS Saint-Étienne": "Saint-Étienne|St Etienne", "Angers SCO": "Angers", "ES Troyes AC": "Troyes", "Lille OSC": "Lille", "Montpellier HSC": "Montpellier",
  "OGC Nice": "Nice", "Olympique Lyonnais": "Lyon|OL", "Olympique de Marseille": "Marseille|OM", "Paris Saint-Germain FC": "Paris SG|PSG|Paris Saint Germain", "RC Strasbourg Alsace": "Strasbourg",
  "Racing Club de Lens": "Lens|RC Lens", "Stade Brestois 29": "Brest", "Stade Rennais FC 1901": "Rennes", "Stade de Reims": "Reims", "Paris FC": "Paris FC",
  "ADO Den Haag": "Den Haag", "AFC Ajax": "Ajax", AZ: "AZ|AZ Alkmaar|Alkmaar", "Almere City FC": "Almere City", "FC Twente '65": "Twente", "Feyenoord Rotterdam": "Feyenoord", NEC: "NEC|NEC Nijmegen|Nijmegen",
  PSV: "PSV|PSV Eindhoven", "PEC Zwolle": "Zwolle", "SBV Excelsior": "Excelsior", "SC Cambuur-Leeuwarden": "Cambuur", "Telstar 1963": "Telstar", "Willem II Tilburg": "Willem II", "Heracles Almelo": "Heracles",
  AVS: "AVS|AFS", "Académico de Viseu FC": "Académico Viseu|Academico Viseu|Acad. Viseu", "CF Estrela da Amadora": "Estrela Amadora|Estrela", "CS Marítimo": "Marítimo", "CD Nacional": "Nacional",
  "GD Estoril Praia": "Estoril", "Sport Lisboa e Benfica": "Benfica|SL Benfica", "Sporting Clube de Braga": "Braga|Sporting Braga", "Sporting Clube de Portugal": "Sporting CP|Sporting|Sporting Lisbon", "Vitória Guimarães": "Vitória Guimarães|Guimaraes|Vitoria SC",
};
const AFFIXES = /^(?:AFC|FC|AC|ACF|AS|SS|SSC|US|CA|CD|RCD|SC|AJ|VfB|VfL|RKC|NAC)\s+|\s+(?:FC|AFC|CF|UD|AC|BC|CFC|Calcio)$/g;

/** "Sporting Clube de Braga" as "Braga". */
export const shortName = (name: string): string => NAMES[name]?.split("|")[0] ?? name.replace(AFFIXES, "").trim();

const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ø/g, "o").replace(/ß/g, "ss").replace(/[’'`.]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const LOOSE = new Set(["fc", "afc", "cf", "sc", "ac", "as", "cd", "ud", "sv", "the"]);
const core = (text: string) => plain(text).split(" ").filter((w) => !LOOSE.has(w)).join(" ");

/** Finds the club that somebody means. Undefined when there is none, or more than one. */
export function findTeam(typed: string, teams: string[]): string | undefined {
  if (teams.includes(typed)) return typed;
  const known = (t: string) => [t, shortName(t), ...(NAMES[t]?.split("|") ?? [])];
  const pass = (test: (name: string) => boolean) => teams.filter((t) => known(t).some(test));
  const exact = pass((n) => plain(n) === plain(typed));
  if (exact.length === 1) return exact[0];
  const wanted = core(typed);
  if (!wanted) return undefined;
  const same = pass((n) => core(n) === wanted);
  if (same.length === 1) return same[0];
  // "Real Racing Club" is part of a longer name. Whole words only, and never one that fits two clubs.
  const part = wanted.length < 4 ? [] : pass((n) => ` ${core(n)} `.includes(` ${wanted} `));
  return part.length === 1 ? part[0] : undefined;
}
