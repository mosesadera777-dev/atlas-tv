"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { withBase } from "@/config/site";
import { getCountry } from "@/lib/countries";
import { isPremiere, which, type Guide, type NewEpisode } from "@/lib/new-episodes";
import { titleHref } from "@/lib/titles";
import { MINUTE, useNow } from "@/lib/use-now";

const WEEK = "week";
const DAY = 24 * 60 * MINUTE;
const iso = (at: number) => {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
function dayName(day: string, now: number): string {
  if (day === iso(now)) return "Today";
  if (day === iso(now + DAY)) return "Tomorrow";
  if (day === iso(now - DAY)) return "Yesterday";
  return new Date(`${day}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

function Row({ e }: { e: NewEpisode }) {
  const country = getCountry(e.country);
  return (
    <li className="flex min-w-0 gap-3 border-b border-line py-3">
      {e.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`https://static.tvmaze.com/uploads/images/${e.image}`} alt="" width={48} height={67} loading="lazy" className="h-[67px] w-12 shrink-0 rounded-sm bg-sunken object-cover" />
      ) : (
        <span className="h-[67px] w-12 shrink-0 rounded-sm bg-sunken" />
      )}
      <div className="min-w-0">
        <h3 className="break-words font-semibold leading-snug">
          <Link href={titleHref({ kind: "show", id: e.id })} prefetch={false} className="hover:underline">
            <bdi>{e.show}</bdi>
          </Link>
        </h3>
        <p className="text-sm">
          {which(e)}
          {isPremiere(e) && <strong className="font-semibold text-needle"> {e.season && e.season > 1 && e.season < 1000 ? "New season" : "New series"}</strong>}
        </p>
        <p className="text-sm text-muted">
          {e.on}
          {country && `, ${country.name}`}
          {e.language && e.language !== "English" && `, in ${e.language}`}
        </p>
      </div>
    </li>
  );
}

/** Which series have new episodes, day by day. `short` shows today only. */
export default function NewEpisodes({ initial, short = false }: { initial: NewEpisode[]; short?: boolean }) {
  const [episodes, setEpisodes] = useState(initial);
  const [picked, setPicked] = useState("");
  const [language, setLanguage] = useState("");
  const now = useNow(true, MINUTE);
  useEffect(() => {
    const control = new AbortController();
    fetch(withBase("/api/new-episodes"), { signal: control.signal })
      .then((res) => (res.ok ? (res.json() as Promise<Guide>) : null))
      .then((guide) => guide?.episodes.length && setEpisodes(guide.episodes))
      .catch(() => {}); // the list that the page was built with stays
    return () => control.abort();
  }, []);
  const days = useMemo(() => [...new Set(episodes.map((e) => e.day))].sort(), [episodes]);
  const languages = useMemo(() => [...Map.groupBy(episodes.filter((e) => e.language), (e) => e.language!)].sort((a, b) => b[1].length - a[1].length).map(([l]) => l), [episodes]);
  if (now === 0) return <p className="panel p-6 text-muted">Looking at the calendar…</p>;
  const today = days.includes(iso(now)) ? iso(now) : (days.at(-1) ?? "");
  const week = days.filter((d) => d >= iso(now));
  const day = days.includes(picked) || picked === WEEK ? picked : today;
  const shown = (day === WEEK ? week : [day]).map((d) => ({ day: d, list: episodes.filter((e) => e.day === d && (!language || e.language === language)) })).filter((d) => d.list.length > 0);
  return (
    <div>
      {!short && (
        <div className="mb-6 grid gap-2 sm:max-w-xl sm:grid-cols-2">
          <select value={day} onChange={(e) => setPicked(e.target.value)} aria-label="Day" className="field">
            {week.length > 1 && <option value={WEEK}>Today and the next days</option>}
            {days.map((d) => (
              <option key={d} value={d}>
                {dayName(d, now)}
              </option>
            ))}
          </select>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Language" className="field">
            <option value="">Any language</option>
            {languages.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {shown.length === 0 ? (
        <p className="panel p-6 text-muted">Nothing new that day in this language.</p>
      ) : (
        shown.map(({ day: d, list }) => (
          <section key={d} className="mb-10 last:mb-0" aria-label={dayName(d, now)}>
            {day === WEEK && <h2 className="display mb-4 text-2xl sm:text-3xl">{dayName(d, now)}</h2>}
            <ul className="grid gap-x-8 border-t border-line-strong sm:grid-cols-2 lg:grid-cols-3">
              {list.slice(0, short ? 9 : undefined).map((e) => (
                <Row key={e.id} e={e} />
              ))}
            </ul>
          </section>
        ))
      )}
      <p className="mt-4 text-sm text-muted">
        Listings from{" "}
        <a href="https://www.tvmaze.com" target="_blank" rel="noopener" className="link">
          TVmaze
        </a>{" "}
        (
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener" className="link">
          CC BY-SA
        </a>
        ). These episodes play on the channel or service named, not here.
      </p>
    </div>
  );
}
