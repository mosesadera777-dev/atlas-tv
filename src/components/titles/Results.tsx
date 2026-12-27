"use client";

import Link from "next/link";
import { useState } from "react";
import type { Found, TitleCard } from "@/lib/titles";
import { useTitles } from "@/lib/use-titles";
import Picture from "./Picture";
import Poster, { POSTER_GRID, PosterShape } from "./Poster";
import Trouble from "./Trouble";

interface Props {
  /** Question to /api/titles, without the page. */
  path: string;
  page?: number;
  /** For search results, which the source cannot filter itself. */
  fits?: (t: TitleCard) => boolean;
}
/** One page of titles, and below it the next one when asked for. */
export default function Results({ path, page = 1, fits = () => true }: Props) {
  const [next, setNext] = useState(false);
  const { data, trouble, waiting, again } = useTitles<Found>(`${path}${path.includes("?") ? "&" : "?"}page=${page}`);
  if (trouble) return <Trouble kind={trouble} again={again} />;
  if (waiting || !data)
    return (
      <div role="status" className={POSTER_GRID}>
        <span className="sr-only">Loading</span>
        {Array.from({ length: 12 }, (_, i) => (
          <PosterShape key={i} />
        ))}
      </div>
    );
  const titles = data.titles.filter(fits);
  return (
    <>
      {data.people.length > 0 && (
        <ul className="mb-8 grid gap-3 min-[30rem]:grid-cols-2 lg:grid-cols-4">
          {data.people.map((p) => (
            <li key={p.id}>
              <Link href={`/discover?${p.kind}=${p.id}&name=${encodeURIComponent(p.name)}`} prefetch={false} className="panel group flex min-w-0 items-center gap-3 p-2.5 hover:border-line-strong">
                <Picture name={p.photo} size="small" person className="size-14 shrink-0 rounded-full object-top" />
                <span className="min-w-0">
                  <span className="block truncate font-semibold group-hover:underline">{p.name}</span>
                  <span className="block truncate text-sm text-muted">{p.known || "Actor"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {titles.length > 0 ? (
        <div className={POSTER_GRID}>
          {titles.map((t) => (
            <Poster key={`${t.kind}${t.id}`} title={t} />
          ))}
        </div>
      ) : (
        page === 1 && data.people.length === 0 && <p className="panel p-6 text-muted">{data.more ? "Nothing on this page fits. There is more below." : "Nothing matches. Try another word or fewer filters."}</p>
      )}
      {data.more &&
        (next ? (
          <div className="mt-6">
            <Results path={path} page={page + 1} fits={fits} />
          </div>
        ) : (
          <button type="button" className="key mt-6 min-h-11 max-sm:w-full" onClick={() => setNext(true)}>
            Show more
          </button>
        ))}
    </>
  );
}
