"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Clock, Heart, RefreshCw, Search, Tv, X, type LucideIcon } from "lucide-react";
import { allChannels } from "@/lib/all-channels";
import type { Channel } from "@/lib/channel-rules";
import { CONTINENTS, continentOf, getCountry } from "@/lib/countries";
import { findChannels, type Filters } from "@/lib/find-channels";
import { count } from "@/lib/format";
import { useStations } from "@/lib/use-stations";
import { useLibrary } from "@/store/library";
import ChannelGrid from "./ChannelGrid";
import CountryPicker from "./CountryPicker";
import CountryPlate from "./CountryPlate";

type View = "channels" | "favorites" | "recent";
const TABS: { id: View; label: string; Icon: LucideIcon }[] = [
  { id: "channels", label: "Channels", Icon: Tv },
  { id: "favorites", label: "Favorites", Icon: Heart },
  { id: "recent", label: "Recent", Icon: Clock },
];

// The open tab lives in the address, so that /channels#favorites can be bookmarked.
const HASH_EVENT = "atlas-tv:view";
const subscribe = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  window.addEventListener(HASH_EVENT, notify);
  return () => {
    window.removeEventListener("hashchange", notify);
    window.removeEventListener(HASH_EVENT, notify);
  };
};
const currentView = (): View => {
  const hash = window.location.hash.slice(1);
  return hash === "favorites" || hash === "recent" ? hash : "channels";
};
function openView(view: View) {
  const { pathname, search } = window.location;
  window.history.replaceState(window.history.state, "", view === "channels" ? pathname + search : `#${view}`);
  window.dispatchEvent(new Event(HASH_EVENT));
}

export interface Choices {
  countries: string[];
  kinds: { slug: string; name: string }[];
  languages: { code: string; name: string }[];
}

/** Search and filters over every channel. `top` are countries for a row of their own, after the visitor's. `initial` is rendered on the server, so something is there before any script runs. */
export default function ChannelBrowser({ initial, total, choices, top, kind = "", page = 24 }: { initial: Channel[]; total: number; choices: Choices; top?: string[]; kind?: string; page?: number }) {
  const start: Filters = { query: "", continent: "", country: "", kind, language: "" };
  const [filters, setFilters] = useState(start);
  const [all, setAll] = useState<Channel[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(page);
  const view = useSyncExternalStore(subscribe, currentView, () => "channels" as View);
  const { favorites, recent, load, clearRecent } = useLibrary();
  useEffect(() => load(), [load]);
  const reception = useStations();
  const own = reception?.country ?? "";
  const dark = useMemo(() => new Set(reception?.dark), [reception]);
  const { continent } = filters;
  const row =
    top &&
    (continent
      ? top.filter((c) => continentOf(c) === continent).sort((a, b) => Number(b === own) - Number(a === own))
      : [...(choices.countries.includes(own) ? [own] : []), ...top.slice(0, 24).filter((c) => c !== own)]);

  const changed = (Object.keys(start) as (keyof Filters)[]).some((k) => filters[k] !== start[k]);
  const needsAll = changed || shown > initial.length || view !== "channels";
  function fetchAll() {
    setFailed(false);
    allChannels().then(setAll, () => setFailed(true));
  }
  useEffect(() => {
    if (needsAll && !all) allChannels().then(setAll, () => setFailed(true));
  }, [needsAll, all]);

  // The picks of the page stay in front for as long as nothing is chosen.
  const found = useMemo(() => {
    if (!all) return initial;
    const list = findChannels(all, filters, own, dark);
    if (changed) return list;
    const front = new Set(initial.map((c) => c.id));
    return [...initial, ...list.filter((c) => !front.has(c.id))];
  }, [all, filters, changed, initial, own, dark]);
  const countries = useMemo(() => choices.countries.flatMap((c) => getCountry(c) ?? []), [choices.countries]);
  const kept = (view === "favorites" ? favorites : recent).flatMap((id) => all?.find((c) => c.id === id) ?? []);
  const counts = { channels: 0, favorites: favorites.length, recent: recent.length };

  function update(patch: Partial<Filters>) {
    setFilters({ ...filters, ...patch });
    setShown(page);
  }
  const waiting = needsAll && !all;
  const inAll = changed ? found.length : total;

  return (
    <div>
      <div role="tablist" aria-label="Channel lists" className="mb-5 flex gap-1.5">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => openView(id)} className={`key px-3 ${view === id ? "key-on" : ""}`}>
            <Icon className="size-4 max-[400px]:hidden" aria-hidden="true" />
            {label}
            {counts[id] > 0 && <span className="readout text-xs opacity-70">{counts[id]}</span>}
          </button>
        ))}
      </div>

      {view === "channels" && (
        <>
          {top && (
            <div role="group" aria-label="Continent" className="-mx-1 mb-1 flex gap-2 overflow-x-auto px-1 pb-2">
              {["", ...CONTINENTS].map((name) => (
                <button key={name} type="button" aria-pressed={continent === name} onClick={() => update({ continent: name, country: "" })} className={`key min-h-11 shrink-0 ${continent === name ? "key-on" : ""}`}>
                  {name || "World"}
                </button>
              ))}
            </div>
          )}
          {row && (
            <div key={continent} role="group" aria-label="Country" className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-2">
              {["", ...row].map((code) => (
                <button key={code} type="button" aria-pressed={filters.country === code} onClick={() => update({ country: code })} className={`key min-h-11 shrink-0 ${filters.country === code ? "key-on [&>span]:border-current [&>span]:text-inherit" : ""}`}>
                  {code && <CountryPlate code={code} />}
                  {code ? getCountry(code)?.name : continent ? `All of ${continent}` : "All countries"}
                </button>
              ))}
              <Link href="/countries" className="key min-h-11 shrink-0">
                All {choices.countries.length}
              </Link>
            </div>
          )}
          <search className="grid grid-cols-2 gap-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
            <label className="relative block max-sm:col-span-2">
              <span className="sr-only">Channel name</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input type="search" value={filters.query} onChange={(e) => update({ query: e.target.value })} placeholder="Channel name" className="field pl-9" />
            </label>
            <div className="max-sm:col-span-2">
              <CountryPicker countries={countries} selected={filters.country} onSelect={(country) => update({ country, continent: "" })} />
            </div>
            <select value={filters.kind} onChange={(e) => update({ kind: e.target.value })} aria-label="Kind" className="field">
              <option value="">Any kind</option>
              {choices.kinds.map((k) => (
                <option key={k.slug} value={k.slug}>
                  {k.name}
                </option>
              ))}
            </select>
            <select value={filters.language} onChange={(e) => update({ language: e.target.value })} aria-label="Language" className="field">
              <option value="">Any language</option>
              {choices.languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </search>
          {changed && (
            <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted" role="status">
              {!waiting && count(found.length, "channel")}
              <button type="button" onClick={() => update(start)} className="inline-flex items-center gap-1.5 hover:text-ink">
                <X className="size-4" aria-hidden="true" /> Clear filters
              </button>
            </p>
          )}
        </>
      )}

      <div className="mt-5" aria-busy={waiting && !failed}>
        {waiting && failed ? (
          <div className="panel p-6">
            <p className="font-semibold">The list of channels did not load</p>
            <p className="mt-1 text-muted">Check your connection, then try again.</p>
            <button type="button" onClick={fetchAll} className="key mt-4">
              <RefreshCw className="size-4" aria-hidden="true" /> Try again
            </button>
          </div>
        ) : waiting && (changed || view !== "channels") ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading channels">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="panel h-[74px] animate-pulse" />
            ))}
          </div>
        ) : view !== "channels" ? (
          kept.length > 0 ? (
            <>
              <ChannelGrid channels={kept} withCountry />
              {view === "recent" && (
                <button type="button" onClick={clearRecent} className="key mt-5">
                  Clear history
                </button>
              )}
            </>
          ) : (
            <p className="panel p-6 text-muted">
              {view === "favorites" ? "No favorites yet. Press the heart on any channel to keep it here." : "Nothing watched yet. Channels you open appear here."}
            </p>
          )
        ) : found.length === 0 ? (
          <p className="panel p-6 text-muted">No channel matches. Try another country, kind or language, or clear the filters.</p>
        ) : (
          <>
            <ChannelGrid channels={found.slice(0, shown)} list={found} withCountry />
            {shown < inAll && (
              <div className="mt-6 flex justify-center">
                <button type="button" onClick={() => setShown(shown + 24)} className="key min-h-11 px-6">
                  Show more channels
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
