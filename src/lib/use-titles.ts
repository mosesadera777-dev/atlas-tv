"use client";

import { useCallback, useEffect, useState } from "react";
import { withBase } from "@/config/site";

export type Trouble = "offline" | "not_found" | "busy" | "no_key" | "broken";
interface Answer {
  path: string;
  turn: number;
  data?: unknown;
  trouble?: Trouble;
}
/** Answers of this visit, so that going back shows the page at once. */
const seen = new Map<string, unknown>();

/** Asks /api/titles/`path`. Null asks nothing. */
export function useTitles<T>(path: string | null): { data?: T; trouble?: Trouble; waiting: boolean; again: () => void } {
  const [turn, setTurn] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  useEffect(() => {
    if (path === null || seen.has(path)) return;
    const control = new AbortController();
    const limit = setTimeout(() => control.abort("slow"), 20_000);
    fetch(withBase(`/api/titles/${path}`), { signal: control.signal })
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        if (res.ok && data) {
          seen.set(path, data);
          return setAnswer({ path, turn, data });
        }
        setAnswer({ path, turn, trouble: data?.error === "not_found" || data?.error === "busy" || data?.error === "no_key" ? data.error : "broken" });
      })
      .catch(() => {
        // A new question took the place of this one. Only a slow answer counts as trouble.
        if (!control.signal.aborted || control.signal.reason === "slow") setAnswer({ path, turn, trouble: navigator.onLine ? "broken" : "offline" });
      })
      .finally(() => clearTimeout(limit));
    return () => {
      clearTimeout(limit);
      control.abort();
    };
  }, [path, turn]);
  const again = useCallback(() => setTurn((n) => n + 1), []);
  if (path === null) return { waiting: false, again };
  const here = answer?.path === path && answer.turn === turn ? answer : null;
  const data = (here?.data ?? seen.get(path)) as T | undefined;
  return { data, trouble: data ? undefined : here?.trouble, waiting: !data && !here, again };
}
