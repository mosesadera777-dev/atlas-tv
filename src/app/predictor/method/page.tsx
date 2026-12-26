import type { Metadata } from "next";
import Shell from "@/components/predictor/Shell";
import report from "@/data/predictor.json";
import { formatDate, formatNumber } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { ELO_SHARE, HALF_LIFE } from "@/lib/predictor/model";

const path = "/predictor/method";
const pct = (v: number) => `${Math.round(v * 100)}%`;
const heading = "display text-2xl sm:text-3xl";
export const metadata: Metadata = pageMetadata({
  title: "How good is the predictor?",
  description: `How the predictor did on ${formatNumber(report.matches)} matches it had not seen, league by league, and how it works.`,
  path,
});

export default function MethodPage() {
  return (
    <Shell
      path={path}
      title="How good is it?"
      lead={`We replayed the past seasons and forecast ${formatNumber(report.matches)} matches, each from results before that week only. The favourite won ${pct(report.right)} of them. Always choosing the home team would have been right ${pct(report.homeWins)} of the time.`}
    >
      <div className="mt-14 grid gap-x-14 gap-y-14 lg:grid-cols-2">
        <section aria-labelledby="said">
          <h2 id="said" className={heading}>
            Does 65% mean 65%?
          </h2>
          <p className="mt-3 leading-relaxed text-muted">Good percentages come true as often as they say. The bar is how often the favourite won, the mark is what we had said.</p>
          <table className="mt-5 w-full text-[0.95rem]">
            <thead className="border-b border-line-strong text-left text-sm text-muted">
              <tr>
                <th className="py-1.5 font-medium">We said</th>
                <th className="w-1/2 py-1.5 font-medium">It happened</th>
                <th className="py-1.5 text-right font-medium">Matches</th>
              </tr>
            </thead>
            <tbody>
              {report.said.map((s) => (
                <tr key={s.from} className="border-b border-line">
                  <td className="readout py-2.5">{pct(s.said)}</td>
                  <td className="py-2.5">
                    <span className="flex items-center gap-3">
                      <span className="relative h-2 flex-1 rounded-sm bg-sunken" title={`Said ${pct(s.said)}, happened ${pct(s.right)}`} aria-hidden="true">
                        <span className="absolute inset-y-0 left-0 rounded-r-sm bg-home" style={{ width: pct(s.right) }} />
                        <span className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: pct(s.said) }} />
                      </span>
                      <span className="readout w-10 text-right">{pct(s.right)}</span>
                    </span>
                  </td>
                  <td className="readout py-2.5 text-right text-muted">{formatNumber(s.matches)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section aria-labelledby="leagues">
          <h2 id="leagues" className={heading}>
            League by league
          </h2>
          <p className="mt-3 leading-relaxed text-muted">Some leagues are harder to call than others. The Championship is famous for it.</p>
          <table className="mt-5 w-full text-[0.95rem]">
            <thead className="border-b border-line-strong text-left text-sm text-muted">
              <tr>
                <th className="py-1.5 font-medium">League</th>
                <th className="py-1.5 text-right font-medium">Favourite won</th>
                <th className="py-1.5 text-right font-medium">Matches</th>
              </tr>
            </thead>
            <tbody>
              {report.leagues.toSorted((a, b) => b.right - a.right).map((l) => (
                <tr key={l.slug} className="border-b border-line">
                  <td className="py-2">{l.name}</td>
                  <td className="readout py-2 text-right">{pct(l.right)}</td>
                  <td className="readout py-2 text-right text-muted">{formatNumber(l.matches)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <div className="prose-atlas mt-14">
        <h2>How it works</h2>
        <p>
          Every team gets two numbers from its past scores: how much it scores and how much it concedes, compared with an average team of the
          league. Recent matches count most; after {HALF_LIFE} days a match counts half. From those numbers and home advantage follows the
          chance of every score from 0:0 to 10:10, a method that Dixon and Coles published in 1997.
        </p>
        <p>
          A second opinion comes from an Elo rating, as in chess, which rises with every win and more so against strong teams. It makes up{" "}
          {pct(ELO_SHARE)} of the forecast. The rest comes from the scores.
        </p>
        <h2>What it cannot do</h2>
        <p>
          It sees scores and nothing else: no injuries, line-ups, transfers or managers. Newly promoted teams are hard to judge at first. Even a
          clear favourite loses often, and football has a draw in about one match out of four that hardly any model sees coming.
        </p>
        <p>
          With results that are three months old, the favourite won {pct(report.late.right)} of the time. That is why each page says which
          results it rests on. The test was last run on {formatDate(report.syncedAt)}.
        </p>
      </div>
    </Shell>
  );
}
