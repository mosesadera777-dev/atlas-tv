import Link from "next/link";
import { getSeriesMaker } from "@/content/series-makers";
import { pictureOf } from "@/lib/dailymotion";
import { count } from "@/lib/format";
import type { SeriesCardData } from "@/lib/series-cards";

export default function SeriesCard({ series }: { series: SeriesCardData }) {
  return (
    <Link href={`/series/${series.slug}`} prefetch={false} className="panel group flex min-w-0 flex-col overflow-hidden hover:border-line-strong">
      <span className="relative block aspect-video w-full overflow-hidden bg-sunken">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pictureOf(series.image)} alt="" width={320} height={180} loading="lazy" className="size-full object-cover" />
        <span className="absolute bottom-2 right-2 rounded-sm bg-[#0d1014] px-2 py-1 text-xs font-semibold text-white">{count(series.count, "episode")}</span>
      </span>
      <span className="flex flex-1 flex-col gap-1.5 p-3">
        <span className="line-clamp-2 font-semibold leading-snug group-hover:underline">
          <bdi>{series.name}</bdi>
        </span>
        <span className="mt-auto text-sm text-muted">{getSeriesMaker(series.by)?.name}, {series.at.slice(0, 4)}</span>
      </span>
    </Link>
  );
}
