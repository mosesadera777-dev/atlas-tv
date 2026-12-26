"use client";

import { useEffect, useState } from "react";
import { Play, Tv } from "lucide-react";
import { STATIONS, type Station } from "@/content/stations";
import { playStation, setSize, usePlayer } from "@/store/player";
import CountryPlate from "./CountryPlate";

function StationCard({ station }: { station: Station }) {
  const status = usePlayer((s) => (s.current?.id === station.id ? s.status : null));
  const on = status && status !== "error";
  return (
    <article className={`panel flex min-w-0 items-center gap-3 p-3 ${status ? "border-needle" : "hover:border-line-strong"}`}>
      <button
        type="button"
        className={`key size-12 shrink-0 rounded-full p-0 ${status ? "key-on" : ""}`}
        aria-label={on ? `Show ${station.name}` : `Watch ${station.name}`}
        onClick={() => (on ? setSize("stage") : playStation(station))}
      >
        {status ? <Tv className="size-5" aria-hidden="true" /> : <Play className="size-5 translate-x-px" fill="currentColor" aria-hidden="true" />}
      </button>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold leading-snug">{station.name}</h3>
        <p className="mt-0.5 flex items-start gap-2 text-sm text-muted">
          <CountryPlate code={station.country} />
          <span>{status === "error" ? "Not showing right now" : station.shows}</span>
        </p>
      </div>
    </article>
  );
}

/** TV channels with football that are on the air and open in the visitor's country. The Worker decides which. */
export default function Stations() {
  const [open, setOpen] = useState<string[] | null>(null);
  useEffect(() => {
    const control = new AbortController();
    fetch("/api/stations", { signal: control.signal })
      .then(async (res) => res.ok && setOpen(((await res.json()) as { open: string[] }).open))
      .catch(() => {}); // offline, or the page runs without the Worker
    return () => control.abort();
  }, []);
  const list = STATIONS.filter((s) => open?.includes(s.id));
  if (list.length === 0) return null;
  return (
    <section aria-labelledby="stations" className="mt-16">
      <h2 id="stations" className="display text-3xl sm:text-4xl">
        Football on free TV
      </h2>
      <p className="mb-6 mt-3 max-w-[62ch] leading-relaxed text-muted">
        Whole channels, straight from the broadcaster. Between matches they show their other programs, and some block the picture abroad
        while a match is on.
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => (
          <StationCard key={s.id} station={s} />
        ))}
      </div>
    </section>
  );
}
