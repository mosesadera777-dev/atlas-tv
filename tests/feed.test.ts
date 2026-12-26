import { describe, expect, it } from "vitest";
import { feedUrl, isMatch, merge, parseFeed } from "@/lib/feed";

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
    ["Vancouver Whitecaps vs. New England Revolution | Full Match Highlights", "videos"],
    ["Aberdeen 0-3 Celtic | HIGHLIGHTS | William Hill Premiership", "videos"],
  ] as const)("not %s", (title, list) => expect(isMatch(title, list)).toBe(false));
});
