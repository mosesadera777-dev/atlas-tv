import type { Metadata } from "next";
import LeaguePage from "@/components/predictor/LeaguePage";
import { PREDICTOR_LEAGUES } from "@/content/predictor";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Football predictor: Premier League and seven more leagues",
  description: "Free football predictions with their track record: the chance of a win, a draw and each score, worked out from three seasons of results.",
  path: "/predictor",
});

export default function PredictorPage() {
  return <LeaguePage slug={PREDICTOR_LEAGUES[0].slug} />;
}
