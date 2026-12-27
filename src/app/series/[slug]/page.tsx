import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import EpisodeList from "@/components/EpisodeList";
import JsonLd from "@/components/JsonLd";
import SeriesCard from "@/components/SeriesCard";
import { getSeriesMaker } from "@/content/series-makers";
import { count, formatDate } from "@/lib/format";
import { breadcrumbList } from "@/lib/jsonld";
import { clip, pageMetadata } from "@/lib/metadata";
import { CARDS, SERIES } from "@/lib/shows";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => SERIES.map(({ slug }) => ({ slug }));
const find = async ({ params }: Props) => {
  const { slug } = await params;
  return SERIES.find((s) => s.slug === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const series = await find(props);
  if (!series) return {};
  const maker = getSeriesMaker(series.by)!.name;
  return pageMetadata({
    title: clip(`${series.name}: whole episodes, free`),
    description: clip(`Watch ${count(series.episodes.length, "episode")} of ${series.name}, free from ${maker}’s own channel and without an account.`),
    path: `/series/${series.slug}`,
  });
}

export default async function OneSeriesPage(props: Props) {
  const series = await find(props);
  if (!series) notFound();
  const maker = getSeriesMaker(series.by)!;
  const more = CARDS.filter((c) => c.by === series.by && c.slug !== series.slug).slice(0, 6);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Series", path: "/series" },
    { name: series.name, path: `/series/${series.slug}` },
  ];
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-8 mt-6 max-w-3xl">
        <h1 className="display break-words text-4xl sm:text-5xl">
          <bdi>{series.name}</bdi>
        </h1>
        <p className="mt-4 text-lg text-muted">
          {count(series.episodes.length, "episode")} from {maker.name}, the newest of {formatDate(series.at)}
        </p>
      </header>
      <EpisodeList series={series} maker={maker.name} />
      {more.length > 0 && (
        <section aria-labelledby="more" className="mt-16">
          <h2 id="more" className="display mb-6 text-2xl sm:text-3xl">
            More from {maker.name}
          </h2>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[30rem]:grid-cols-2 lg:grid-cols-3">
            {more.map((c) => (
              <SeriesCard key={c.slug} series={c} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
