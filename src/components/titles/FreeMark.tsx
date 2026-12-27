"use client";

import { Play } from "lucide-react";
import type { TitleCard } from "@/lib/titles";
import { useHere } from "@/lib/use-here";

/** On the poster of what can be watched on this site, from beginning to end. */
export default function FreeMark({ title: { kind, id } }: { title: Pick<TitleCard, "kind" | "id"> }) {
  const here = useHere();
  if (!here || (kind === "movie" ? !here.films.some((f) => f.id === id) : kind !== "tv" || !here.series.some((s) => s.id === id))) return null;
  return (
    <span className="absolute left-2 top-2 flex items-center gap-1 rounded-sm bg-needle px-2 py-1 text-xs font-semibold text-on-needle">
      <Play className="size-3" fill="currentColor" aria-hidden="true" /> Watch here
    </span>
  );
}
