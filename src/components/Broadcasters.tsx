import Link from "next/link";
import { BROADCASTERS, getLeague, type League } from "@/content/leagues";
import { BIG_NAMES, isBig } from "@/lib/football";
import { inWords } from "@/lib/format";
import CountryPlate from "./CountryPlate";

const HOUSES: [name: string, slugs: RegExp][] = [
  ["DAZN", /^dazn-/],
  ["Sky Sports", /^sky-/],
  ["ESPN", /^espn-/],
  ["beIN SPORTS", /^bein-/],
  ["TNT Sports", /^tnt-/],
];
const nameOf = (slug: string) => (isBig(slug) ? BIG_NAMES[slug] : getLeague(slug)!.name);
const shows = (b: League) => {
  const names = (b.covers ?? []).map(nameOf);
  return names.length > 3 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more` : inWords(names);
};

/** The official channels of the big sports broadcasters, by house. */
export default function Broadcasters() {
  const rest = BROADCASTERS.filter((b) => !HOUSES.some(([, slugs]) => slugs.test(b.slug)));
  const groups: [string, League[]][] = [...HOUSES.map(([name, slugs]): [string, League[]] => [name, BROADCASTERS.filter((b) => slugs.test(b.slug))]), ["More broadcasters", rest]];
  return (
    <div className="columns-1 gap-10 sm:columns-2 lg:columns-3">
      {groups.map(([name, list]) => (
        <div key={name} className={`mb-8 ${list.length < 9 ? "break-inside-avoid-column" : ""}`}>
          <h3 className="pb-2 font-semibold">{name}</h3>
          <ul className="border-t border-line-strong">
            {list.map((b) => (
              <li key={b.slug} className="break-inside-avoid border-b border-line">
                <Link href={`/league/${b.slug}`} prefetch={false} className="group flex items-start justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate font-medium group-hover:underline">{b.name}</span>
                    <span className="block text-sm text-muted">
                      {shows(b)}
                      {!b.quiet && ", also whole matches"}
                    </span>
                  </span>
                  {b.country && (
                    <span className="pt-0.5">
                      <CountryPlate code={b.country} />
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
