"use client";

import { withBase } from "@/config/site";
import { useEffect, useState } from "react";
import type { TableData } from "@/lib/table-types";

/** Results and table. They need a key at football-data.org, and stay invisible without it. */
export default function LeagueTable({ slug, results = true }: { slug: string; results?: boolean }) {
  const [data, setData] = useState<TableData | null>(null);
  useEffect(() => {
    const control = new AbortController();
    fetch(withBase(`/api/table/${slug}`), { signal: control.signal })
      .then((r) => (r.ok ? (r.json() as Promise<TableData>) : null))
      .then((d) => d && setData(d))
      .catch(() => {});
    return () => control.abort();
  }, [slug]);
  if (!data || (data.rows.length === 0 && (data.results.length === 0 || !results))) return null;
  return (
    <div className="space-y-10">
      {results && data.results.length > 0 && (
        <section aria-labelledby="results">
          <h2 id="results" className="display text-2xl">
            Results
          </h2>
          <ul className="mt-4 border-t border-line-strong">
            {data.results.map((r) => (
              <li key={r.at + r.home} className="flex items-baseline justify-between gap-3 border-b border-line py-2 text-[0.95rem]">
                <span>
                  {r.home} <span className="text-muted">v</span> {r.away}
                </span>
                <span className="readout shrink-0">
                  {r.score[0]}:{r.score[1]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {data.rows.length > 0 && (
        <section aria-labelledby="table">
          <h2 id="table" className="display text-2xl">
            Table
          </h2>
          <table className="mt-4 w-full text-[0.95rem]">
            <thead className="border-b border-line-strong text-left text-sm text-muted">
              <tr>
                <th className="py-1.5 font-medium">#</th>
                <th className="py-1.5 font-medium">Team</th>
                <th className="py-1.5 text-right font-medium">Played</th>
                <th className="py-1.5 text-right font-medium">+/−</th>
                <th className="py-1.5 text-right font-medium">Points</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.team} className="border-b border-line">
                  <td className="readout w-8 py-1.5 text-muted">{r.place}</td>
                  <td className="py-1.5">{r.team}</td>
                  <td className="readout py-1.5 text-right">{r.played}</td>
                  <td className="readout py-1.5 text-right">{r.difference > 0 ? `+${r.difference}` : r.difference}</td>
                  <td className="readout py-1.5 text-right font-semibold">{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {results && <p className="text-sm text-muted">Football data provided by the Football-Data.org API.</p>}
    </div>
  );
}
