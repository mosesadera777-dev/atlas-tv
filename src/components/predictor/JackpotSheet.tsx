"use client";

import { useState } from "react";
import { PREDICTOR_LEAGUES } from "@/content/predictor";
import { loadHistory, loadLeague } from "@/lib/predictor/load";
import { favourite, forecast, type Forecast } from "@/lib/predictor/model";
import { MAX_LINES, SIGN, asText, correctPicks, markOf, oneIn, parseSheet, type Line } from "@/lib/predictor/sheet";
import { findTeam, shortName } from "@/lib/predictor/teams";
import ChanceBar from "./ChanceBar";

const FILL = 13;
type Row = { line: string; home?: string; away?: string; forecast?: Forecast; problem?: string };

async function look(text: string): Promise<Row[]> {
  const histories = await Promise.all(PREDICTOR_LEAGUES.map(async ({ slug }) => ({ slug, teams: (await loadHistory(slug))?.teams ?? [] })));
  if (histories.every((h) => h.teams.length === 0)) throw new Error("no results");
  return Promise.all(
    parseSheet(text).map(async ({ line, teams }): Promise<Row> => {
      if (!teams) return { line, problem: "Not understood. Write “Home v Away”." };
      let known = "";
      for (const h of histories) {
        const [home, away] = [findTeam(teams[0], h.teams), findTeam(teams[1], h.teams)];
        known ||= home ?? away ?? "";
        if (!home || !away || home === away) continue;
        const league = await loadLeague(h.slug);
        const f = league && forecast(league.model, league.teams.indexOf(home), league.teams.indexOf(away));
        if (f) return { line, home: shortName(home), away: shortName(away), forecast: f };
      }
      return { line, problem: known ? "These two are not in the same league here." : "Not in the eight leagues we cover." };
    })
  );
}

/** One pick for every match on a jackpot or pools coupon. */
export default function JackpotSheet() {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [state, setState] = useState<"" | "busy" | "failed" | "copied">("");
  const run = async (work: () => Promise<void>) => {
    setState("busy");
    try {
      await work();
      setState("");
    } catch {
      setState("failed");
    }
  };
  const read = (sheet: string) => run(async () => setRows(await look(sheet)));
  const fill = () =>
    run(async () => {
      const leagues = await Promise.all(PREDICTOR_LEAGUES.map((l) => loadLeague(l.slug)));
      const now = new Date().toISOString();
      const next = leagues
        .flatMap((l) => l?.plan.map((m) => ({ when: m.when, line: `${shortName(l.teams[m.home])} v ${shortName(l.teams[m.away])}` })) ?? [])
        .filter((m) => m.when > now)
        .sort((a, b) => a.when.localeCompare(b.when))
        .slice(0, FILL);
      const sheet = next.map((m) => m.line).join("\n");
      setText(sheet);
      setRows(await look(sheet));
    });
  const lines = rows.filter((r): r is Row & Line => r.forecast !== undefined);
  const best = lines.map((l) => Math.max(l.forecast.home, l.forecast.draw, l.forecast.away));
  const spread = correctPicks(best);
  const atLeast = (n: number) => spread.slice(n).reduce((a, b) => a + b, 0);
  return (
    <div className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void read(text);
        }}
      >
        <label htmlFor="sheet" className="text-sm font-semibold">
          Your matches, one on each line
        </label>
        <textarea
          id="sheet"
          className="field mt-1.5 min-h-72 py-2.5 leading-relaxed"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"Arsenal v Chelsea\nInter v Milan\nBenfica v Porto"}
          spellCheck={false}
        />
        <p className="mt-2 text-sm text-muted">Up to {MAX_LINES}. Numbers and odds that you paste along are skipped. Nothing is sent or saved.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" className="key key-main" disabled={state === "busy" || !text.trim()}>
            Get my picks
          </button>
          <button type="button" className="key" disabled={state === "busy"} onClick={() => void fill()}>
            Use the next {FILL} matches
          </button>
        </div>
      </form>
      <div aria-live="polite" className="min-w-0">
        {state === "busy" && <p className="text-muted">Working it out…</p>}
        {state === "failed" && <p>The results did not load. Check your connection and try again.</p>}
        {rows.length === 0 && state === "" && (
          <p className="max-w-[55ch] text-muted">Your picks appear here: 1 for the home team, X for a draw, 2 for the away team, with the chance of each.</p>
        )}
        {lines.length > 0 && (
          <div className="panel mb-6 p-5">
            <p className="display text-2xl">
              All {lines.length} right: {oneIn(atLeast(lines.length))}
            </p>
            <p className="mt-2 text-muted">
              Expect about {Math.round(best.reduce((a, b) => a + b, 0))} correct picks.
              {lines.length > 3 && ` The chance of ${lines.length - 2} or more is ${oneIn(atLeast(lines.length - 2))}.`}
            </p>
            <button
              type="button"
              className="key mt-4"
              onClick={() => void navigator.clipboard.writeText(asText(lines)).then(() => setState("copied"), () => {})}
            >
              {state === "copied" ? "Copied" : "Copy the picks"}
            </button>
          </div>
        )}
        <ol className={rows.length > 0 ? "border-t border-line-strong" : ""}>
          {rows.map((r, i) => (
            <li key={i} className="flex gap-4 border-b border-line py-4">
              <span className={`readout grid size-10 shrink-0 place-items-center rounded-md text-lg font-semibold ${r.forecast ? "bg-ink text-bg" : "well text-muted"}`}>
                {r.forecast ? SIGN[favourite(r.forecast)] : "?"}
              </span>
              <div className="min-w-0 flex-1">
                {r.forecast ? (
                  <>
                    <p className="mb-2 flex items-baseline justify-between gap-3">
                      <span className="font-semibold">
                        {r.home} <span className="font-normal text-muted">v</span> {r.away}
                      </span>
                      <span className="shrink-0 text-sm text-muted">{markOf(r.forecast)}</span>
                    </p>
                    <ChanceBar chances={r.forecast} home={r.home!} away={r.away!} />
                  </>
                ) : (
                  <>
                    <p className="font-semibold">{r.line}</p>
                    <p className="text-sm text-muted">{r.problem}</p>
                  </>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
