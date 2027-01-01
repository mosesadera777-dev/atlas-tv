import { withBase } from "@/config/site";
import { useEffect, useState } from "react";

export interface Reception {
  /** The visitor's country as Cloudflare sees it, empty when unknown. */
  country: string;
  /** Ids from stations.ts that can be watched there. */
  open: string[];
  /** Channels that showed no picture in the last daily tests. */
  dark?: string[];
}
let asked: Promise<Reception | null> | undefined;
let known: Reception | null = null;

const ask = async (): Promise<Reception | null> => {
  try {
    const res = await fetch(withBase("/api/stations"));
    if (res.ok) return (known = (await res.json()) as Reception);
  } catch {} // offline, or the page runs without the Worker
  asked = undefined; // the next page may ask again
  return null;
};

/** For parts that choose a channel: done when the answer is there, or when it has taken too long to wait for. */
export const askReception = (patience = 1_500): Promise<unknown> => Promise.race([(asked ??= ask()), new Promise((done) => setTimeout(done, patience))]);
/** What is known so far, for parts that cannot wait. */
export const reception = () => ({ own: known?.country ?? "", dark: new Set(known?.dark) });

/** What the visitor can receive. */
export function useStations(): Reception | null {
  const [answer, setAnswer] = useState<Reception | null>(null);
  useEffect(() => {
    let gone = false;
    void (asked ??= ask()).then((next) => !gone && setAnswer(next));
    return () => {
      gone = true;
    };
  }, []);
  return answer;
}
