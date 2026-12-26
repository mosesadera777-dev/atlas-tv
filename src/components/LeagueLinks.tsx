import Link from "next/link";
import { GROUPS, LEAGUES } from "@/content/leagues";
import { videosOf } from "@/lib/tv";

/** Every league by part of the world, with the number of whole matches we found. */
export default function LeagueLinks({ headingLevel = 3 }: { headingLevel?: 2 | 3 }) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div className="columns-1 gap-10 sm:columns-2 lg:columns-3">
      {GROUPS.map((group) => (
        <div key={group} className="mb-8 break-inside-avoid-column">
          <Heading className="pb-2 font-semibold">{group}</Heading>
          <ul className="border-t border-line-strong">
            {LEAGUES.filter((l) => l.group === group).map((l) => {
              const whole = videosOf(l.slug).filter((v) => v.match).length;
              return (
                <li key={l.slug} className="border-b border-line">
                  <Link href={`/league/${l.slug}`} prefetch={false} className="group flex items-baseline justify-between gap-3 py-2">
                    <span className="min-w-0 truncate font-medium group-hover:underline">{l.name}</span>
                    <span className="shrink-0 text-sm text-muted">{whole ? `${whole} ${whole === 1 ? "match" : "matches"}` : "highlights"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
