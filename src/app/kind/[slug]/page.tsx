import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import ChannelBrowser from "@/components/ChannelBrowser";
import JsonLd from "@/components/JsonLd";
import { count } from "@/lib/format";
import { breadcrumbList } from "@/lib/jsonld";
import { getKind } from "@/lib/kinds";
import { clip, pageMetadata } from "@/lib/metadata";
import { CHOICES, LIVE_KINDS, channelsOfKind } from "@/lib/tv-choices";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => LIVE_KINDS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const kind = getKind((await params).slug);
  if (!kind) return {};
  const channels = channelsOfKind(kind);
  return pageMetadata({
    title: `${kind.name}: live TV channels`,
    description: clip(`Watch ${count(channels.length, "free channel")} live: ${channels.slice(0, 5).map((c) => c.name).join(", ")}. ${kind.lead}`),
    path: `/kind/${kind.slug}`,
  });
}

export default async function KindPage({ params }: Props) {
  const kind = getKind((await params).slug);
  if (!kind) notFound();
  const channels = channelsOfKind(kind);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Live TV", path: "/channels" },
    { name: kind.name, path: `/kind/${kind.slug}` },
  ];
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-10 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">{kind.name}</h1>
        <p className="mt-5 text-lg leading-relaxed">{kind.lead}</p>
        <p className="mt-2 text-muted">{count(channels.length, "channel")}</p>
      </header>
      <ChannelBrowser initial={channels.slice(0, 24)} total={channels.length} choices={CHOICES} kind={kind.slug} />
      <nav aria-label="Other kinds" className="mt-14">
        <h2 className="display text-2xl">Other kinds</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {LIVE_KINDS.filter((k) => k !== kind).map((k) => (
            <li key={k.slug}>
              <Link href={`/kind/${k.slug}`} className="key">
                {k.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
