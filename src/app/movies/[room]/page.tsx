import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import FilmList from "@/components/FilmList";
import JsonLd from "@/components/JsonLd";
import Programme from "@/components/Programme";
import { count } from "@/lib/format";
import { breadcrumbList } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { FILMS_IN, OPEN_ROOMS, ROOM_PAGES, newest } from "@/lib/movies";

type Props = { params: Promise<{ room: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => ROOM_PAGES.map(({ slug }) => ({ room: slug }));
const find = async ({ params }: Props) => {
  const { room } = await params;
  return ROOM_PAGES.find((r) => r.slug === room);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const room = await find(props);
  if (!room) return {};
  const metadata = pageMetadata({ title: `${room.name}: free films, always running`, description: `${room.lead} ${count(FILMS_IN[room.slug].length, "film")}, free and without an account.`, path: `/movies/${room.slug}` });
  return room.trial ? { ...metadata, robots: { index: false } } : metadata;
}

export default async function RoomPage(props: Props) {
  const room = await find(props);
  if (!room) notFound();
  const films = FILMS_IN[room.slug];
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Movies", path: "/movies" },
    { name: room.name, path: `/movies/${room.slug}` },
  ];
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mb-8 mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">{room.name}</h1>
        <p className="mt-5 text-lg leading-relaxed">{room.lead}</p>
      </header>
      <Programme room={room} />
      <section aria-labelledby="films" className="mt-14">
        <h2 id="films" className="display mb-6 text-3xl sm:text-4xl">
          Start one from the beginning
        </h2>
        <FilmList initial={(room.slug === "classics" ? films : newest(films)).slice(0, 12)} total={films.length} what="films" room={room.slug} />
      </section>
      <nav aria-label="Other rooms" className="mt-14">
        <h2 className="display text-2xl">Other rooms</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {OPEN_ROOMS.filter((r) => r !== room).map((r) => (
            <li key={r.slug}>
              <Link href={`/movies/${r.slug}`} className="key">
                {r.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
