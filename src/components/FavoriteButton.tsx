"use client";

import { useEffect } from "react";
import { Heart } from "lucide-react";
import { useLibrary } from "@/store/library";

export default function FavoriteButton({ id, name }: { id: string; name: string }) {
  const { favorites, load, toggle } = useLibrary();
  useEffect(() => load(), [load]);
  const on = favorites.includes(id);
  const action = on ? `Remove ${name} from favorites` : `Add ${name} to favorites`;
  return (
    <button type="button" onClick={() => toggle(id)} aria-pressed={on} aria-label={action} title={action} className="key-flat shrink-0">
      <Heart className={`size-[1.15rem] ${on ? "text-needle" : ""}`} fill={on ? "currentColor" : "none"} aria-hidden="true" />
    </button>
  );
}
