import { describe, expect, it } from "vitest";
import { competitionOf } from "@/lib/competition";
import { feedUrl, fileUnder, isMatch, merge, parseFeed } from "@/lib/feed";

const entry = (id: string, title: string, at: string, path = "watch?v=") =>
  `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title><link href="https://www.youtube.com/${path}${id}"/><published>${at}</published></entry>`;

describe("the YouTube feed", () => {
  it("reads videos, decodes titles and leaves out Shorts and broken entries", () => {
    const xml = `<feed><title>Channel</title>${entry("aaaaaaaaaaa", "Brighton &amp; Hove Albion v Fulham &#39;26", "2026-12-20T14:00:00+00:00")}${entry("bbbbbbbbbbb", "Goal", "2026-12-20T14:00:00+00:00", "shorts/")}${entry("bad", "x", "2026-12-20T14:00:00+00:00")}${entry("ccccccccccc", "x", "never")}</feed>`;
    expect(parseFeed(xml, "efl", "live")).toEqual([
      { id: "aaaaaaaaaaa", title: "Brighton & Hove Albion v Fulham '26", at: "2026-12-20T14:00:00.000Z", league: "efl", match: true },
    ]);
  });
  it("asks for the lists without Shorts", () => {
    expect(feedUrl("UCabc", "live")).toContain("playlist_id=UULVabc");
    expect(feedUrl("UCabc", "videos")).toContain("playlist_id=UULFabc");
  });
  it("puts the newest first and keeps the first copy of a video", () => {
    const v = (id: string, at: string, match: boolean) => ({ id, at, match, title: id, league: "efl" });
    expect(merge([v("a", "2026-01-01", true)], [v("b", "2026-02-01", false), v("a", "2026-01-01", false)])).toEqual([v("b", "2026-02-01", false), v("a", "2026-01-01", true)]);
  });
});

describe("telling matches from everything else (real titles)", () => {
  it.each([
    ["Western Sydney Wanderers v Newcastle Jets - A-League Men 2026/27 - Matchweek 10", "live"],
    ["EN VIVO | VASCO DA GAMA vs. SPORTIVO LUQUEÑO | CONMEBOL LIBERTADORES FUTBOL PLAYA 2026", "live"],
    ["RE-LIVE | Hannover 96 - Hertha BSC | U 19 DFB-Pokal Junioren – Viertelfinale", "live"],
    ["🔴 LIVE:  Al Kholood v Al Hilal", "live"],
    ["EM DIRETO 🔴 BOXING DAY HULL CITY X LIVERPOOL | PREMIER LEAGUE 2026/2027", "live"],
    ["Lega Serie A | Roma vs Juventus - Full Match LIVE 🔴", "live"],
    ["LIVE |Torpedo-BELAZ— Baranovichi | Торпедо-БЕЛАЗ — Барановичи", "live"],
    ["Galatasaray vs Fenerbahçe | FULL MATCH IN 4K | Istanbul Derby | Süper Lig 2026/27", "videos"],
    ["FULL MATCH | Spain v Argentina | Final | FIFA World Cup 2026™", "videos"],
    ["Kawasaki Frontale v Kashiwa Reysol - Full Match | J.League", "videos"],
  ] as const)("%s", (title, list) => expect(isMatch(title, list)).toBe(true));
  it.each([
    ["EN VIVO | SORTEO DE LAS FASES PRELIMINARES DE LA CONMEBOL LIBERTADORES 2027", "live"],
    ["🔴 ATHLETIC CLUB vs REAL BETIS - PREVIA DEL PARTIDO", "live"],
    ["AO VIVO: TREINO DA SELEÇÃO FEMININA PRINCIPAL - 04/12/2026", "live"],
    ["Watch LIVE: #EFLAwards 2026 🏆 - Part Two", "live"],
    ["MBAPPÉ ou NEYMAR : Qui est le MEILLEUR ? - Le SAV de la Ligue 1", "live"],
    ["2026 CPL - U SPORTS DRAFT Presented by Degree 🇨🇦", "live"],
    ["#ConferenciaLPF | Rosario Central - Vélez | Final", "live"],
    ["Aston Villa vs Leeds | LIVE Build-Up From Villa Park 🍿", "live"],
    ["Pré-Jogo Real Madrid x Osasuna | João Nuno Gonçalo e Pedro Azevedo | EM DIRETO", "live"],
    ["WATCHPARTY: O DÉRBI LISBOETA | SLBENFICA X SPORTING CP | INIMIGOS DO FIM (SEM IMAGENS)", "live"],
    ["🔔 LIVE: USWNT DEFEAT MEXICO 3-1 in CONCACAF W Third Place Match! | Full Match Reaction", "live"],
    ["Vancouver Whitecaps vs. New England Revolution | Full Match Highlights", "videos"],
    ["Aberdeen 0-3 Celtic | HIGHLIGHTS | William Hill Premiership", "videos"],
  ] as const)("not %s", (title, list) => expect(isMatch(title, list)).toBe(false));
});

describe("which competition a broadcaster shows (real titles)", () => {
  it.each([
    ["LIVE | Sheffield Utd vs Middlesbrough | Championship | SportyTV", "efl"],
    ["RE-LIVE | West Bromwich Albion - Sheffield United | Championship 22. Spieltag", "efl"],
    ["JOGO COMPLETO: A CORUÑA X REAL MADRID | LALIGA 26/27 | 17ª RODADA", "laliga"],
    ["Celta Fortuna vs CD Eldense | LALIGA HYPERMOTION", "laliga-2"],
    ["JOGO COMPLETO: ST. PAULI X HERTHA BERLIN | 2. BUNDESLIGA 2026/27 - 16ª RODADA", "bundesliga"],
    ["Lega Serie A | Roma vs Juventus - Full Match LIVE 🔴", "serie-a"],
    ["VILA NOVA X ATLÉTICO-GO | PLAYOFF DE ACESSO | REPRISE I BRASILEIRÃO SÉRIE B", "brazil"],
    ["AL QADSIAH X AL KHALEEJ | AO VIVO E COM IMAGENS | SAUDI PRO LEAGUE", "saudi-pro-league"],
    ["FULHAM X ARSENAL| Premier League 2026/27", "premier-league"],
    ["Hamburger SV - FC Bayern München | 13. Spieltag | Frauen Bundesliga", null],
    ["COPA DO MUNDO DE ESQUI ALPINO - MADONNA DI CAMPIGLIO - SLALOM", null],
    ["🏀 NBA Highlights | Denver Nuggets @ Golden State Warriors", null],
    ["Cambrian v Haverfordwest | Welsh Premier League", null],
  ])("%s", (title, league) => expect(competitionOf(title)).toBe(league));

  it("names the broadcaster and leaves other sports out", () => {
    const v = (title: string, match = true) => ({ id: title, title, at: "2026-12-26", league: "x", match });
    const tv = { slug: "x", covers: ["laliga"] };
    expect(fileUnder([v("A X B | LALIGA"), v("Slalom X")], tv)).toEqual([{ ...v("A X B | LALIGA"), league: "laliga", by: "x" }]);
    expect(fileUnder([v("Барселона VS Реал"), v("Interview", false)], { ...tv, footballOnly: true })).toEqual([{ ...v("Барселона VS Реал"), by: "x" }]);
    expect(fileUnder([v("A - B")], { slug: "x" })).toEqual([v("A - B")]);
  });
});
