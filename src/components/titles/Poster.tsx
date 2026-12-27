import Link from "next/link";
import { Star } from "lucide-react";
import { titleHref, yearOf, type TitleCard } from "@/lib/titles";
import Picture from "./Picture";

export function Rating({ value }: { value?: number }) {
  if (!value) return null;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap" aria-label={`Rated ${value} out of 10`}>
      <Star className="size-3.5 text-needle" fill="currentColor" aria-hidden="true" />
      {value.toFixed(1)}
    </span>
  );
}

export default function Poster({ title }: { title: TitleCard }) {
  const year = yearOf(title);
  return (
    <Link href={titleHref(title)} prefetch={false} className="group flex min-w-0 flex-col gap-2 rounded-lg">
      <Picture name={title.poster} size="poster" className="aspect-[2/3] w-full rounded-lg border border-line transition-[border-color] group-hover:border-line-strong" />
      <span className="min-w-0">
        <span className="line-clamp-2 font-semibold leading-snug group-hover:underline">
          <bdi>{title.title}</bdi>
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-sm text-muted">
          {year}
          <Rating value={title.rating} />
          <span>{title.kind === "movie" ? "Movie" : "Series"}</span>
        </span>
      </span>
    </Link>
  );
}
export function PosterShape() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col gap-2 motion-reduce:animate-none">
      <div className="aspect-[2/3] w-full rounded-lg bg-sunken" />
      <div className="h-4 w-4/5 rounded-sm bg-sunken" />
      <div className="h-3.5 w-1/2 rounded-sm bg-sunken" />
    </div>
  );
}
export const POSTER_GRID = "grid grid-cols-2 gap-x-4 gap-y-6 min-[30rem]:grid-cols-3 md:grid-cols-4 lg:grid-cols-6";
export const POSTER_STRIP = "-mx-1 flex snap-x scroll-px-1 gap-4 overflow-x-auto px-1 pb-3 [&>*]:w-36 [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-44";
