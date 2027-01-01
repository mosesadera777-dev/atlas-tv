import { describe, expect, it } from "vitest";
import { BROADCASTERS, LEAGUES, getLeague } from "@/content/leagues";
import { getCountry } from "@/lib/countries";
import { printDial } from "@/lib/dial-layout";
import { ROWS } from "@/lib/dial";
import { parseFixtures, zonedToUtc } from "@/lib/fixtures";
import type { Channel } from "@/lib/channel-rules";
import { TV_COUNTRIES, allMatches, howMany } from "@/lib/tv";

describe("leagues", () => {
  it("have one address and one channel each", () => {
    expect(new Set(LEAGUES.map((l) => l.slug)).size).toBe(LEAGUES.length);
    expect(new Set(LEAGUES.map((l) => l.channel)).size).toBe(LEAGUES.length);
    for (const l of LEAGUES) {
      expect(l.channel, l.slug).toMatch(/^UC[\w-]{22}$/);
      if (l.country) expect(getCountry(l.country), l.slug).toBeDefined();
    }
  });
  it("have broadcasters that cover competitions we know, and count as limited", () => {
    expect(BROADCASTERS.length).toBeGreaterThan(5);
    for (const b of BROADCASTERS) {
      expect(b.limited, b.slug).toBe(true);
      expect(b.covers?.length, b.slug).toBeGreaterThan(0);
      for (const c of b.covers ?? []) expect(getLeague(c)?.covers === undefined && getLeague(c), `${b.slug}: ${c}`).toBeTruthy();
    }
  });
  it("that block nearly everybody stay off the front page", () => {
    const limited = LEAGUES.filter((l) => l.limited).map((l) => l.slug);
    expect(limited).toContain("bundesliga");
    expect(allMatches().some((v) => limited.includes(v.by ?? v.league))).toBe(false);
  });
});

it("says how many channels of a country play everywhere", () => {
  const c = (more: object = {}) => ({ id: "x", name: "x", country: "TG", categories: [], site: "", url: "https://a.tg/a.m3u8", ...more }) as Channel;
  const taped = c({ url: "", tube: "UCx", programs: true });
  expect(howMany([c(), c({ part: true }), c({ home: true })])).toBe("2 live channels");
  expect(howMany([c(), taped])).toBe("1 live channel and 1 with its newest programs");
  expect(howMany([taped, c({ home: true, tube: "UCy", programs: true })])).toBe("2 channels with their newest programs");
  expect(howMany([c({ home: true })])).toBe("1 channel, closed to other countries or off the air");
});

it("the dial prints every country that has a channel", () => {
  const face = printDial();
  expect(face.cities.map((c) => c.code).sort()).toEqual(TV_COUNTRIES.map((c) => c.code).sort());
  for (const c of face.cities) expect(c.row).toBeLessThan(ROWS);
});

describe("fixtures", () => {
  it("turn local kick-off times into UTC, summer and winter", () => {
    expect(zonedToUtc("2026-12-26", "15:00", "Europe/London")).toBe("2026-12-26T15:00:00.000Z");
    expect(zonedToUtc("2027-04-10", "15:00", "Europe/London")).toBe("2027-04-10T14:00:00.000Z");
    expect(zonedToUtc("2027-01-03", "21:00", "Europe/Madrid")).toBe("2027-01-03T20:00:00.000Z");
  });
  it("never carry scores, which are months out of date", () => {
    const [f] = parseFixtures({ matches: [{ date: "2026-09-01", team1: "A", team2: "B", score: { ft: [1, 0] } } as never] }, "Europe/London");
    expect(f).toEqual({ day: "2026-09-01", home: "A", away: "B" });
  });
});

