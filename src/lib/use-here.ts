"use client";

import { useEffect, useState } from "react";
import { withBase } from "@/config/site";
import type { Here } from "./watch";

let asked: Promise<Here> | undefined;
let here: Here | undefined;
const load = () =>
  (asked ??= fetch(withBase("/watch.json"))
    .then((res) => (res.ok ? (res.json() as Promise<Here>) : Promise.reject(new Error(String(res.status)))))
    .then((list) => (here = list))
    .catch((error) => {
      asked = undefined; // ask again next time
      throw error;
    }));
/** What can be watched here. Loaded once, and without it the pages simply have no such button. */
export function useHere(): Here | undefined {
  const [list, setList] = useState(here);
  useEffect(() => {
    let on = true;
    if (!here) load().then((l) => on && setList(l), () => {});
    return () => {
      on = false;
    };
  }, []);
  return list;
}
