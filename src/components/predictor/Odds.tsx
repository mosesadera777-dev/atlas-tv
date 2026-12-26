"use client";

import { useId, useState } from "react";

const pct = (v: number) => `${Math.round(v * 100)}%`;
const readOdds = (text: string) => Number(text.trim().replace(",", "."));

/** Holds a bookmaker's odds against our estimate. */
export default function Odds({ forecast, home, away }: { forecast: { home: number; draw: number; away: number }; home: string; away: string }) {
  const [side, setSide] = useState<"home" | "draw" | "away">("home");
  const [text, setText] = useState("");
  const id = useId();
  const odds = readOdds(text);
  const chance = forecast[side];
  const worth = chance * odds - 1;
  return (
    <div className="border-t border-line pt-4 sm:col-span-2">
      <p className="font-semibold">Compare with a bookmaker’s odds</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label htmlFor={`${id}s`} className="sr-only">
          Result
        </label>
        <select id={`${id}s`} className="field w-auto max-w-full" value={side} onChange={(e) => setSide(e.target.value as typeof side)}>
          <option value="home">{home} wins</option>
          <option value="draw">Draw</option>
          <option value="away">{away} wins</option>
        </select>
        <label htmlFor={`${id}o`} className="sr-only">
          Decimal odds
        </label>
        <input id={`${id}o`} className="field w-28" inputMode="decimal" placeholder="2.15" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <p aria-live="polite" className="mt-2 max-w-[60ch] text-muted">
        {odds > 1 && odds < 1000 ? (
          <>
            These odds need {pct(1 / odds)} to break even. We say {pct(chance)}, which is odds of {(1 / chance).toFixed(2)}. By our estimate the
            bet {Math.abs(worth) < 0.005 ? "breaks even" : `${worth > 0 ? "returns" : "loses"} ${pct(Math.abs(worth))} on average`}.
            {worth > 0.1 && " A gap this large usually means that the bookmaker knows something we do not, such as an injury."}
          </>
        ) : text.trim() ? (
          "Type decimal odds above 1, such as 2.15."
        ) : (
          `Our estimate is odds of ${(1 / chance).toFixed(2)}.`
        )}
      </p>
    </div>
  );
}
