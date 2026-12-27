/** Recognizes from a broadcaster's title which of our competitions a video belongs to. The first rule that fits wins. */
const RULES: [slug: string | null, pattern: RegExp][] = [
  // Not on the site, or not football at all, although the words below would fit.
  [null, /frauen|\bfeminin[oae]?\b|kadın|futsal|beach soccer|praia|handball|andebol|basket|\bnba\b|ncaa|\be-?(premier|sports|football)\b|\b[uс]-?1\d\b/iu],
  [null, /(egyptian|russian|ukrainian|welsh|irish|ghana|kenya\w*|nigeria\w*|indian|scottish women'?s) premier league/i],
  ["saudi-pro-league", /saudi|saudita|\bspl\b/i],
  ["afc-clubs", /\bafc champions/i],
  ["caf", /\bcaf\b|\bafcon\b/i],
  ["concacaf", /concacaf/i],
  ["libertadores", /libertadores/i],
  ["conmebol", /sudamericana|sul-americana|conmebol/i],
  ["brazil", /brasileir[aã]o|copa do brasil/i],
  ["womens-super-league", /\bwsl\b|women['’]s super league/i],
  ["uefa", /champions league|liga dos campe[oõ]es|europa league|conference league|youth league|nations league|\bu?wcl\b|\bucl\b/i],
  ["efl", /\befl\b|carabao|league (one|two)\b|(^|\|)\s*championship\b/i],
  ["fa-cup", /\bfa cup\b/i],
  ["spfl", /\bspfl\b|scottish premiership/i],
  ["premier-league", /premier league|\bepl\b|premijer liga(?! bih)|プレミアリーグ|프리미어리그|الدوري ال[إا]نجليزي الممتاز/iu],
  ["laliga-2", /hypermotion/i],
  ["laliga", /\bla ?liga\b|ラ・リーガ|(^|\|)\s*campeonato espanhol/i],
  ["dfb", /dfb.?pokal/i],
  ["bundesliga", /bundesliga/i],
  // Brazilians write "Série A" for their own league.
  ["brazil", /\bsérie a\b(?!.*(italian|serie a))/i],
  ["serie-a", /\bserie a\b|supercoppa|coppa italia|campeonato italiano/i],
  ["ligue-2", /\bligue 2\b/i],
  ["ligue-1", /\bligue 1\b/i],
  ["turkey", /s[uü]per lig\b/i],
  ["portugal", /liga portugal|primeira liga|campeonato portugu[eê]s/i],
];

export const competitionOf = (title: string): string | null => RULES.find(([, pattern]) => pattern.test(title))?.[0] ?? null;
