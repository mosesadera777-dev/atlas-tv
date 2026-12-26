import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { getPredictorLeague, predictorPath } from "@/content/predictor";
import { readLeague, type History } from "@/lib/predictor/league";
import report from "@/data/predictor.json";
import LeagueForecasts from "./LeagueForecasts";
import Shell from "./Shell";

/** Matches written into the page itself. The browser loads the rest. */
const WRITTEN = 30;

export default function LeaguePage({ slug }: { slug: string }) {
  const { name, league: page } = getPredictorLeague(slug)!;
  const history = JSON.parse(readFileSync(join(process.cwd(), "public/results", `${slug}.json`), "utf8")) as History;
  const league = readLeague(history, new Date().toISOString().slice(0, 10))!;
  const tested = report.leagues.find((l) => l.slug === slug)!;
  return (
    <Shell
      path={predictorPath(slug)}
      title={`${name} predictor`}
      lead={
        <>
          What past scores say about the next matches. In a test on {tested.matches.toLocaleString("en-US")} matches of this league, the
          favourite won {Math.round(tested.right * 100)}% of the time.
          {page && (
            <>
              {" "}
              Rather watch? See the{" "}
              <Link href={`/league/${page}`} className="link">
                league’s free videos
              </Link>
              .
            </>
          )}
        </>
      }
    >
      <LeagueForecasts key={slug} slug={slug} initial={{ ...league, plan: league.plan.slice(0, WRITTEN) }} />
    </Shell>
  );
}
