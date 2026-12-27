"use client";

import { useEffect, useState } from "react";
import { withBase } from "@/config/site";
import { isOn, type FootballData } from "@/lib/football";

const SOON = 15 * 60_000;

/** The matches of the big leagues. While one is on, or about to begin, the scores are asked for every minute. Null: no answer. */
export function useFootball(): FootballData | null | undefined {
  const [data, setData] = useState<FootballData | null | undefined>();
  useEffect(() => {
    const control = new AbortController();
    let last = 0;
    let latest: FootballData | null = null;
    const go = async () => {
      last = Date.now();
      try {
        const res = await fetch(withBase("/api/football"), { signal: control.signal });
        if (res.ok) latest = (await res.json()) as FootballData;
      } catch {} // offline, or the page runs without the Worker
      // A failed refresh keeps what is there.
      if (!control.signal.aborted) setData(latest);
    };
    const look = () => {
      const now = Date.now();
      const busy = latest?.matches.some((m) => isOn(m, now) || isOn(m, now + SOON));
      if (document.visibilityState === "visible" && now - last > (busy ? 55_000 : 290_000)) void go();
    };
    void go();
    const timer = setInterval(look, 20_000);
    document.addEventListener("visibilitychange", look);
    return () => {
      control.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, []);
  return data;
}
