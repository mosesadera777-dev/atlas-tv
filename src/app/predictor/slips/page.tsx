import type { Metadata } from "next";
import Shell from "@/components/predictor/Shell";
import Slips from "@/components/predictor/Slips";
import { pageMetadata } from "@/lib/metadata";

const path = "/predictor/slips";
export const metadata: Metadata = pageMetadata({
  title: "Daily and weekly football slips, with their record",
  description: "The likeliest picks of the day and the week from eight European leagues, and how every earlier slip ended.",
  path,
});

export default function SlipsPage() {
  return (
    <Shell path={path} title="Slips and record" lead="The likeliest picks of today and of this week. A slip never changes once it is out, and every one stays here with its result.">
      <Slips />
    </Shell>
  );
}
