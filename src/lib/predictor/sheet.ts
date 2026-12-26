import { favourite, percentages, type Forecast, type Outcome } from "./model.ts";

export const MAX_LINES = 20;
export const SIGN: Record<Outcome, "1" | "X" | "2"> = { home: "1", draw: "X", away: "2" };

/** Reads one match a line: "3. Arsenal vs Chelsea 1.95 3.40 4.10". Numbers around the teams are skipped. */
export function parseSheet(text: string): { line: string; teams: [string, string] | null }[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, MAX_LINES)
    .map((line) => {
      const bare = line.replace(/^#?\d{1,2}[.):\]]\s*/, "").replace(/(?:\s+\d{1,3}[.,]\d{1,3}){1,3}$/, "");
      const parts = bare.split(/\s+(?:vs?\.?|versus|x|[-–—])\s+|\t+/i).map((p) => p.trim()).filter(Boolean);
      return { line, teams: parts.length === 2 ? [parts[0], parts[1]] : null };
    });
}

export type Mark = "Banker" | "Draw risk" | "Open";
/** How far to trust a pick. */
export function markOf(f: Forecast): Mark | null {
  const best = Math.max(f.home, f.draw, f.away);
  if (best >= 0.6) return "Banker";
  if (f.draw >= 0.28) return "Draw risk";
  return best < 0.45 ? "Open" : null;
}

/** The chance of exactly 0, 1, 2… correct picks, if matches do not affect each other. */
export function correctPicks(chances: number[]): number[] {
  return chances.reduce<number[]>((d, p) => [...d, 0].map((v, k) => v * (1 - p) + (k > 0 ? d[k - 1] * p : 0)), [1]);
}

/** "1 in 1,200", or "35%" when that says more. */
export const oneIn = (chance: number): string => {
  if (chance >= 0.1) return `${Math.round(chance * 100)}%`;
  const n = 1 / chance;
  const round = 10 ** (Math.floor(Math.log10(n)) - 1);
  return `1 in ${(Math.round(n / round) * round).toLocaleString("en-US")}`;
};

export interface Line {
  home: string;
  away: string;
  forecast: Forecast;
}
export function asText(lines: Line[]): string {
  return lines
    .map(({ home, away, forecast }, i) => {
      const p = percentages(forecast);
      return `${i + 1}. ${home} v ${away}: ${SIGN[favourite(forecast)]} (1 ${p.home}%, X ${p.draw}%, 2 ${p.away}%)`;
    })
    .join("\n");
}
