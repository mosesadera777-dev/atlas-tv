"use client";

import { withBase } from "@/config/site";
import { useState } from "react";
import { Shuffle } from "lucide-react";
import type { Channel } from "@/lib/channel-rules";
import { plays } from "@/lib/main-stations";
import { askReception, reception } from "@/lib/use-stations";
import { playChannel, usePlayer } from "@/store/player";

/** Tunes in to a channel somewhere else in the world. */
export default function SurpriseButton() {
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    try {
      const [res] = await Promise.all([fetch(withBase("/dial.json")), askReception()]);
      const all = Object.values((await res.json()) as Record<string, Channel[]>);
      const here = usePlayer.getState().current?.id;
      const { own, dark } = reception();
      const others = all.flatMap((list) => list.find((c) => c.id !== here && plays(c, own, dark)) ?? []);
      if (others.length > 0) playChannel(others[Math.floor(Math.random() * others.length)]);
    } catch {
      /* offline: nothing to tune in to */
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" className="key min-h-12 px-5 text-base" onClick={() => void go()} disabled={busy}>
      <Shuffle className="size-5" aria-hidden="true" />
      Surprise me
    </button>
  );
}
