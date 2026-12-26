import type { Metadata } from "next";
import JackpotSheet from "@/components/predictor/JackpotSheet";
import Shell from "@/components/predictor/Shell";
import { pageMetadata } from "@/lib/metadata";

const path = "/predictor/jackpot";
export const metadata: Metadata = pageMetadata({
  title: "Jackpot sheet: a pick for every match",
  description: "Paste the matches of a football jackpot or pools coupon and get one pick for each, with its chance and the odds of getting them all right.",
  path,
});

export default function JackpotPage() {
  return (
    <Shell path={path} title="Jackpot sheet" lead="Paste the matches on your coupon and get one pick for each, with an honest look at your chance of getting them all right.">
      <JackpotSheet />
    </Shell>
  );
}
