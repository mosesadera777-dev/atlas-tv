/** Planned matches from openfootball (public domain). Its scores lag behind by months, so only the plan is used. */
export interface Fixture {
  day: string;
  /** Kick-off in UTC, when the plan has a time. */
  at?: string;
  home: string;
  away: string;
}

/** A wall-clock time in a time zone as UTC. */
export function zonedToUtc(day: string, time: string, timeZone: string): string {
  const guess = new Date(`${day}T${time}:00Z`);
  const seen = new Intl.DateTimeFormat("sv-SE", { timeZone, dateStyle: "short", timeStyle: "medium" }).format(guess);
  return new Date(2 * guess.getTime() - Date.parse(`${seen.replace(" ", "T")}Z`)).toISOString();
}

export function parseFixtures(data: { matches: { date: string; time?: string; team1: string; team2: string }[] }, timeZone: string): Fixture[] {
  return data.matches
    .map((m) => ({
      day: m.date,
      ...(m.time && /^\d\d:\d\d$/.test(m.time) ? { at: zonedToUtc(m.date, m.time, timeZone) } : {}),
      home: m.team1,
      away: m.team2,
    }))
    .sort((a, b) => (a.at ?? a.day).localeCompare(b.at ?? b.day));
}
