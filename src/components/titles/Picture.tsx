"use client";

import { useState } from "react";
import { Clapperboard, User } from "lucide-react";
import { pictureUrl } from "@/lib/titles";

/** A poster, photo or still. Where there is none, or it does not load, a plain tile. */
export default function Picture({ name, size, person = false, eager = false, className }: { name?: string; size: "small" | "poster" | "still"; person?: boolean; eager?: boolean; className: string }) {
  const [broken, setBroken] = useState("");
  const Icon = person ? User : Clapperboard;
  if (!name || broken === name)
    return (
      <span className={`flex items-center justify-center bg-sunken text-muted ${className}`}>
        <Icon className="size-7 opacity-60" aria-hidden="true" />
      </span>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={pictureUrl(name, size)} alt="" loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setBroken(name)} className={`bg-sunken object-cover ${className}`} />
  );
}
