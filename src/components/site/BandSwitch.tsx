"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { Radio, Tv } from "lucide-react";
import { RADIO_URL } from "@/config/site";
import { stop } from "@/store/player";

const band = "relative flex h-full items-center gap-2 px-3 text-sm font-medium transition-colors";

/** The installed app opens the radio on top of itself, and the picture would go on behind it. In a new tab it may. */
function leave(e: MouseEvent) {
  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) stop();
}

/** From television to radio, like the band switch of a receiver. Atlas Radio has the same one in the same place. */
export default function BandSwitch() {
  return (
    <nav aria-label="Radio or television" className="h-10 border-b border-line bg-sunken lg:h-9">
      <div className="shell flex h-full">
        <a href={RADIO_URL} onClick={leave} className={`${band} -ml-3 text-muted hover:text-ink`}>
          <Radio className="size-4" aria-hidden="true" />
          Radio
        </a>
        <Link href="/" aria-current="true" className={`${band} text-ink`}>
          <Tv className="size-4" aria-hidden="true" />
          TV
          <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-[3px] bg-needle" />
        </Link>
      </div>
    </nav>
  );
}
