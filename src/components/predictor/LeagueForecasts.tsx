"use client";

import { useEffect, useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { formatDate } from "@/lib/format";
import { wasRight, type League } from "@/lib/predictor/league";
import { loadLeague } from "@/lib/predictor/load";
import { forecast } from "@/lib/predictor/model";
import { shortName } from "@/lib/predictor/teams";
import { MINUTE, useNow } from "@/lib/use-now";
import ChanceBar from "./ChanceBar";
import Details, { type Side } from "./Details";

const STEP = 10;
const heading = "display scroll-mt-24 text-2xl sm:text-3xl";
/** Results older than this are worth a warning. */
const OLD = 14 * 864e5;

function AnyMatch({ league, names }: { league: League; names: { id: number; name: string }[] }) {
  const [home, setHome] = useState(names[0].id);
  const [away, setAway] = useState(names[1].id);
  const id = useId();
  const pick = (label: string, value: number, set: (n: number) => void) => (
    <div>
      <label htmlFor={id + label} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <select id={id + label} className="field" value={value} onChange={(e) => set(Number(e.target.value))}>
        {names.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
    </div>
  );
  const f = home === away ? null : forecast(league.model, home, away);
  const side = (n: number): Side => ({ name: shortName(league.teams[n]), strength: league.model.teams[n], form: league.form[n] });
  return (
    <section aria-labelledby="any" className="panel mt-14 p-5 sm:p-6">
      <h2 id="any" className={heading}>
        Any two teams
      </h2>
      <div className="mb-6 mt-4 grid gap-4 sm:grid-cols-2">
        {pick("At home", home, setHome)}
        {pick("Away", away, setAway)}
      </div>
      <div aria-live="polite">
        {f ? (
          <>
            <ChanceBar chances={f} home={side(home).name} away={side(away).name} />
            <Details forecast={f} home={side(home)} away={side(away)} />
          </>
        ) : (
          <p className="text-muted">Choose two different teams.</p>
        )}
      </div>
    </section>
  );
}

/** Everything about one league. `initial` was worked out when the site was built; newer results replace it. */
export default function LeagueForecasts({ slug, initial }: { slug: string; initial: League }) {
  const [league, setLeague] = useState(initial);
  const [shown, setShown] = useState(STEP);
  const now = useNow(true, MINUTE);
  useEffect(() => {
    let gone = false;
    void loadLeague(slug).then((next) => next && !gone && setLeague(next));
    return () => {
      gone = true;
    };
  }, [slug]);
  const today = now ? new Date(now).toISOString().slice(0, 10) : "";
  const next = league.plan.filter((m) => (m.when.length > 10 ? !now || Date.parse(m.when) > now : m.when >= today));
  const dayOf = (when: string) =>
    when.length > 10 && now ? new Date(when).toLocaleDateString("en-CA") : when.slice(0, 10);
  const days = Map.groupBy(next.slice(0, shown), (m) => dayOf(m.when));
  const names = league.current
    .filter((id) => league.model.teams[id])
    .map((id) => ({ id, name: shortName(league.teams[id]) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const side = (n: number): Side => ({ name: shortName(league.teams[n]), strength: league.model.teams[n], form: league.form[n] });
  const ranked = names.toSorted((a, b) => {
    const worth = (id: number) => league.model.teams[id].attack / league.model.teams[id].defence;
    return worth(b.id) - worth(a.id);
  });
  const old = now > 0 && now - Date.parse(league.until) > OLD;
  return (
    <div className="mt-10 grid gap-x-12 gap-y-14 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0">
        <section aria-labelledby="next">
          <h2 id="next" className={heading}>
            Next matches
          </h2>
          <p className="mt-2 text-sm text-muted">
            Based on results up to {formatDate(league.until)}.{old && " Newer ones are not in yet, so expect these to be a little less sharp."}
          </p>
          {next.length === 0 && <p className="mt-5">No matches are planned at the moment.</p>}
          {[...days].map(([day, list]) => (
            <div key={day} className="mt-6">
              <h3 className="border-b border-line-strong pb-1.5 text-sm font-semibold">
                {new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
              </h3>
              <ul>
                {list.map((m) => {
                  const f = forecast(league.model, m.home, m.away);
                  const [home, away] = [shortName(league.teams[m.home]), shortName(league.teams[m.away])];
                  return (
                    <li key={`${m.home}-${m.away}`} className="border-b border-line">
                      <div className="pt-4">
                        <p className="mb-2 flex items-baseline justify-between gap-3">
                          <span className="font-semibold">
                            {home} <span className="font-normal text-muted">v</span> {away}
                          </span>
                          <span className="readout shrink-0 text-sm text-muted">
                            {m.when.length > 10 ? (
                              <time dateTime={m.when}>{now ? new Date(m.when).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "--:--"}</time>
                            ) : (
                              "time not set"
                            )}
                          </span>
                        </p>
                        {f ? (
                          <>
                            <ChanceBar chances={f} home={home} away={away} />
                            <details className="group">
                              <summary className="flex min-h-10 w-fit list-none items-center gap-1 text-sm text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
                                <span className="sr-only">
                                  {home} v {away}:{" "}
                                </span>
                                Details
                                <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                              </summary>
                              <Details forecast={f} home={side(m.home)} away={side(m.away)} />
                            </details>
                          </>
                        ) : (
                          <p className="pb-4 text-sm text-muted">One of these teams has no results in this league yet.</p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {next.length > shown && (
            <button type="button" className="key mt-6" onClick={() => setShown(shown + STEP)}>
              Show more matches
            </button>
          )}
        </section>
        <AnyMatch league={league} names={names} />
      </div>
      <aside className="space-y-12">
        <section aria-labelledby="ratings">
          <h2 id="ratings" className="display text-2xl">
            Team strength
          </h2>
          <p className="mt-2 text-sm text-muted">Goals for and against, compared with an average team in this league (1.0). Recent matches count most.</p>
          <table className="mt-4 w-full text-[0.95rem]">
            <thead className="border-b border-line-strong text-left text-sm text-muted">
              <tr>
                <th className="py-1.5 font-medium">Team</th>
                <th className="py-1.5 text-right font-medium">Attack</th>
                <th className="py-1.5 text-right font-medium">Concedes</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((t) => (
                <tr key={t.id} className="border-b border-line">
                  <td className="py-1.5">{t.name}</td>
                  <td className="readout py-1.5 text-right">{league.model.teams[t.id].attack.toFixed(2)}</td>
                  <td className="readout py-1.5 text-right">{league.model.teams[t.id].defence.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        {league.checked.length > 0 && (
          <section aria-labelledby="checked">
            <h2 id="checked" className="display text-2xl">
              Last results, checked
            </h2>
            <p className="mt-2 text-sm text-muted">
              The favourite won {league.checked.filter(wasRight).length} of the last {league.checked.length}. Each was forecast from earlier results only.
            </p>
            <ul className="mt-4 border-t border-line-strong text-[0.95rem]">
              {league.checked.map((m) => (
                <li key={`${m.day}-${m.home}`} className="flex items-baseline justify-between gap-3 border-b border-line py-2">
                  <span className="min-w-0">
                    {shortName(league.teams[m.home])} <span className="readout">{m.score.join(":")}</span> {shortName(league.teams[m.away])}
                  </span>
                  <span className={`shrink-0 text-sm ${wasRight(m) ? "font-semibold" : "text-muted"}`}>{wasRight(m) ? "✓ right" : "✗ wrong"}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}
