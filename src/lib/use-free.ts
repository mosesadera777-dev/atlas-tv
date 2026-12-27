"use client";

import { useCallback, useEffect, useState } from "react";
import { withBase } from "@/config/site";
import type { FreeList } from "./streaming";

let kept: FreeList | undefined;
/** What other services show free in the visitor's country. Asked once per visit. */
export function useFree(): { list?: FreeList; failed: boolean; again: () => void } {
  const [list, setList] = useState(kept);
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (kept) return;
    const control = new AbortController();
    fetch(withBase("/api/free"), { signal: control.signal })
      .then((res) => (res.ok ? (res.json() as Promise<FreeList>) : Promise.reject(new Error(String(res.status)))))
      .then((l) => setList((kept = l)))
      .catch(() => control.signal.aborted || setFailed(true));
    return () => control.abort();
  }, [turn]);
  const again = useCallback(() => {
    setFailed(false);
    setTurn((n) => n + 1);
  }, []);
  return { list, failed, again };
}
