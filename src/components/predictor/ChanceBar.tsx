import { favourite, percentages, type Chances, type Outcome } from "@/lib/predictor/model";

const FILL: Record<Outcome, string> = { home: "bg-home", draw: "bg-level", away: "bg-away" };

/** Home, draw and away as one bar, with the numbers written above it. The likeliest is in bold. */
export default function ChanceBar({ chances, home, away }: { chances: Chances; home: string; away: string }) {
  const p = percentages(chances);
  const best = favourite(chances);
  const label: Record<Outcome, string> = { home, draw: "Draw", away };
  const keys: Outcome[] = ["home", "draw", "away"];
  return (
    <div>
      <dl className="flex justify-between gap-2 text-sm">
        {keys.map((k) => (
          <div key={k} className={`flex min-w-0 items-baseline gap-1.5 ${k === best ? "font-semibold text-ink" : "text-muted"}`}>
            <dt className="truncate">{label[k]}</dt>
            <dd className="readout shrink-0">{p[k]}%</dd>
          </div>
        ))}
      </dl>
      <div className="mt-1.5 flex h-2 gap-0.5" aria-hidden="true">
        {keys.map((k) => (
          <span key={k} title={`${label[k]} ${p[k]}%`} style={{ flexGrow: p[k] }} className={`basis-0 first:rounded-l-sm last:rounded-r-sm ${FILL[k]}`} />
        ))}
      </div>
    </div>
  );
}
