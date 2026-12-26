import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LeaguePage from "@/components/predictor/LeaguePage";
import { PREDICTOR_LEAGUES, getPredictorLeague, predictorPath } from "@/content/predictor";
import { pageMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ league: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => PREDICTOR_LEAGUES.slice(1).map(({ slug }) => ({ league: slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const league = getPredictorLeague((await params).league);
  if (!league) return {};
  return pageMetadata({
    title: `${league.name} predictions`,
    description: `Free ${league.name} predictions: the chance of a win, a draw and each score in the next matches, with the results of earlier forecasts.`,
    path: predictorPath(league.slug),
  });
}

export default async function PredictorLeaguePage({ params }: Props) {
  const league = getPredictorLeague((await params).league);
  if (!league) notFound();
  return <LeaguePage slug={league.slug} />;
}
