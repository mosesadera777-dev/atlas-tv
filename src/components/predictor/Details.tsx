import Odds from "./Odds";
import type { Forecast, TeamStrength } from "@/lib/predictor/model";

const pct = (v: number) => `${Math.round(v * 100)}%`;
/** "12% more than average" */
function compared(ratio: number): string {
  const by = Math.round((ratio - 1) * 100);
  return by === 0 ? "as many as average" : `${Math.abs(by)}% ${by > 0 ? "more" : "fewer"} than average`;
}

export interface Side {
  name: string;
  strength: TeamStrength;
  form?: string;
}

/** The numbers behind a forecast. */
export default function Details({ forecast: f, home, away }: { forecast: Forecast; home: Side; away: Side }) {
  return (
    <div className="grid gap-x-8 gap-y-5 pb-5 pt-4 text-sm sm:grid-cols-2">
      <dl className="space-y-1.5 [&>div]:flex [&>div]:justify-between [&>div]:gap-3 [&_dt]:text-muted">
        <div>
          <dt>Goals to expect</dt>
          <dd className="readout">
            {f.goals[0].toFixed(1)} : {f.goals[1].toFixed(1)}
          </dd>
        </div>
        <div>
          <dt>Three goals or more</dt>
          <dd className="readout">{pct(f.over25)}</dd>
        </div>
        <div>
          <dt>Both teams score</dt>
          <dd className="readout">{pct(f.bothScore)}</dd>
        </div>
        <div>
          <dt>Likeliest scores</dt>
          <dd className="readout text-right">{f.scores.map((s) => `${s.score.join(":")} ${pct(s.chance)}`).join(", ")}</dd>
        </div>
      </dl>
      <ul className="space-y-3">
        {[home, away].map((t) => (
          <li key={t.name}>
            <p className="font-semibold">
              {t.name}
              {t.form && <span className="ml-2 font-normal text-muted">last {t.form.length}: {[...t.form].join(" ")}</span>}
            </p>
            <p className="text-muted">
              Scores {compared(t.strength.attack)}, concedes {compared(t.strength.defence)}.
            </p>
          </li>
        ))}
      </ul>
      <Odds forecast={f} home={home.name} away={away.name} />
    </div>
  );
}
