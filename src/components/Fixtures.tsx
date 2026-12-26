"use client";

import type { Fixture } from "@/lib/fixtures";
import { formatDate } from "@/lib/format";
import { MINUTE, useNow } from "@/lib/use-now";

const SHOWN = 10;

/** The next planned matches. Times appear in the visitor's own time zone. */
export default function Fixtures({ fixtures }: { fixtures: Fixture[] }) {
  const now = useNow(true, MINUTE);
  const today = now ? new Date(now).toISOString().slice(0, 10) : "";
  const next = fixtures.filter((f) => (f.at && now ? Date.parse(f.at) > now - 2 * 3600_000 : f.day >= today)).slice(0, SHOWN);
  if (next.length === 0) return null;
  const days = Map.groupBy(next, (f) => f.day);
  return (
    <section aria-labelledby="fixtures">
      <h2 id="fixtures" className="display text-2xl">
        Coming up
      </h2>
      {[...days].map(([day, list]) => (
        <div key={day} className="mt-4">
          <h3 className="border-b border-line-strong pb-1.5 text-sm font-semibold">{formatDate(day)}</h3>
          <ul>
            {list.map((f) => (
              <li key={f.home + f.away} className="flex items-baseline justify-between gap-3 border-b border-line py-2 text-[0.95rem]">
                <span>
                  {f.home} <span className="text-muted">v</span> {f.away}
                </span>
                {f.at && (
                  <time dateTime={f.at} className="readout shrink-0 text-sm text-muted">
                    {now ? new Date(f.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "--:--"}
                  </time>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="mt-3 text-sm text-muted">From the season plan. Leagues move matches for television, so check before you make plans.</p>
    </section>
  );
}
