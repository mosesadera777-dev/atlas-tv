"use client";

import { useEffect, useState } from "react";
import { shortName } from "@/lib/predictor/teams";
import { say, slipMessage, title, total, type Board } from "@/lib/telegram/messages";
import { dayKey, verdict, weekKey, type Result, type Slip } from "@/lib/telegram/slips";
import { SITE_URL } from "@/config/site";
import { MINUTE, useNow } from "@/lib/use-now";

type Data = Pick<Board, "slips" | "weeks" | "waiting" | "since">;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const day = (at: string) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const time = (at: string) => new Date(at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const MARK: Record<Result, string> = { WON: "✓ right", LOST: "✗ wrong", VOID: "void" };
const OUTCOME: Record<Result, string> = { WON: "Won", LOST: "Lost", VOID: "Void" };
const heading = "display text-2xl sm:text-3xl";
const nameOf = (s: Slip) => `${title(s)}, ${s.kind === "daily" ? day(s.key) : `week ${Number(s.key.slice(-2))}`}`;

function Legs({ slip }: { slip: Slip }) {
  return (
    <ol className="border-t border-line-strong">
      {slip.legs.map((l) => (
        <li key={l.home + l.away} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
          <div className="min-w-0">
            <p className="font-semibold">{say(l)}</p>
            <p className="text-sm text-muted">
              {shortName(l.home)} {l.score ? <span className="readout">{l.score.join(":")}</span> : "v"} {shortName(l.away)}, {l.league}, {time(l.at)}
            </p>
          </div>
          <p className="shrink-0 text-right">
            <span className="readout font-semibold">{pct(l.chance)}</span>
            <span className={`block text-sm ${l.result === "WON" ? "font-semibold" : "text-muted"}`}>{l.result ? MARK[l.result] : `odds ${l.odds.toFixed(2)}`}</span>
          </p>
        </li>
      ))}
    </ol>
  );
}

function Current({ slip, name, none }: { slip?: Slip; name: string; none: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <section aria-label={name}>
      <h2 className={heading}>{name}</h2>
      {slip ? (
        <>
          <p className="mb-4 mt-2 text-muted">
            All {slip.legs.length} together: {pct(slip.legs.reduce((p, l) => p * l.chance, 1))}
          </p>
          <Legs slip={slip} />
          <button
            type="button"
            className="key mt-4"
            onClick={() => void navigator.clipboard.writeText(new DOMParser().parseFromString(slipMessage(slip, SITE_URL).replaceAll("\n", "<br>\n"), "text/html").body.textContent ?? "").then(() => setCopied(true), () => {})}
          >
            {copied ? "Copied" : "Copy the slip"}
          </button>
        </>
      ) : (
        <p className="mt-3 text-muted">{none}</p>
      )}
    </section>
  );
}

/** The slips of now, how earlier ones ended, and the record of all forecasts. */
export default function Slips() {
  const [data, setData] = useState<Data | "failed" | null>(null);
  const now = useNow(true, MINUTE);
  useEffect(() => {
    const control = new AbortController();
    fetch("/api/telegram/slips", { signal: control.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("no slips"))))
      .then(setData)
      .catch(() => control.signal.aborted || setData("failed"));
    return () => control.abort();
  }, []);
  if (!data || !now) return <p className="mt-10 min-h-96 text-muted">Loading the slips…</p>;
  if (data === "failed") return <p className="mt-10 min-h-96">The slips did not load. Check your connection and reload the page.</p>;
  const current = (kind: Slip["kind"], key: string) => data.slips.find((s) => s.kind === kind && s.key === key);
  const past = data.slips.filter((s) => s.graded).sort((a, b) => b.graded!.localeCompare(a.graded!));
  const all = total(data.weeks);
  const facts = [
    ["Forecasts checked", String(all.matches)],
    ["The favourite won", all.matches ? pct(all.right / all.matches) : "–"],
    ["Slips won", past.length ? `${past.filter((s) => verdict(s) === "WON").length} of ${past.length}` : "–"],
    ["Waiting for a result", String(data.waiting)],
  ];
  return (
    <div className="mt-10 space-y-14">
      <div className="grid gap-x-14 gap-y-14 lg:grid-cols-2">
        <Current slip={current("daily", dayKey(now))} name="Today" none="No slip for today. It comes at about 07:30 UTC on days with a suitable match." />
        <Current slip={current("weekly", weekKey(now))} name="This week" none="No slip this week yet. It comes as soon as three matches are safe enough." />
      </div>
      <section aria-labelledby="record">
        <h2 id="record" className={heading}>
          Record
        </h2>
        <p className="mt-2 max-w-[65ch] text-muted">
          Every forecast is written down before kick-off and checked afterwards, good or bad.
          {data.since ? ` Counted since ${day(data.since)}.` : " The first ones are waiting for their match to end."}
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">
          {facts.map(([name, value]) => (
            <div key={name} className="flex flex-col-reverse border-t border-line-strong pt-3">
              <dt className="text-sm text-muted">{name}</dt>
              <dd className="display text-3xl">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      {past.length > 0 && (
        <section aria-labelledby="past">
          <h2 id="past" className={heading}>
            Earlier slips
          </h2>
          <p className="mb-5 mt-2 text-muted">The last two months. One wrong pick loses the slip.
            {past.some((s) => s.announced) &&
              " Those up to 26 December 2026 come from PitchEdge, where this predictor began. Its daily slips of 24, 25 and 26 December held the same five matches."}</p>
          <div className="border-t border-line-strong">
            {past.map((s) => (
              <details key={s.kind + s.key} className="group border-b border-line">
                <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-4 py-2">
                  <span className="font-semibold">{nameOf(s)}</span>
                  <span className={verdict(s) === "WON" ? "font-semibold" : "text-muted"}>
                    {OUTCOME[verdict(s)]}, {s.legs.filter((l) => l.result === "WON").length} of {s.legs.filter((l) => l.result !== "VOID").length} right
                  </span>
                </summary>
                <div className="pb-5">
                  <Legs slip={s} />
                </div>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
