import { withBase } from "@/config/site";
import { useEffect, useState } from "react";

export interface Reception {
  /** The visitor's country as Cloudflare sees it, empty when unknown. */
  country: string;
  /** Ids from stations.ts that can be watched there. */
  open: string[];
}
let asked: Promise<Reception | null> | undefined;

const ask = async (): Promise<Reception | null> => {
  try {
    const res = await fetch(withBase("/api/stations"));
    if (res.ok) return (await res.json()) as Reception;
  } catch {} // offline, or the page runs without the Worker
  asked = undefined; // the next page may ask again
  return null;
};

/** What the visitor can receive. Asked once, however many parts of the page want to know. */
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
