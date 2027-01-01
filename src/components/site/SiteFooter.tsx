import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ABOUT_NAV, BROWSE_NAV, LEGAL_NAV } from "@/config/nav";
import { RADIO_URL } from "@/config/site";
import { LEAGUES } from "@/content/leagues";

const heading = "text-sm font-semibold";
const links = "mt-3 space-y-2 text-sm text-muted [&_a:hover]:text-ink [&_a:hover]:underline";

/** Linked from every page, so that people and crawlers can reach every hub and policy page. */
export default function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-surface pb-40">
      <div className="shell grid gap-10 pt-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_2.4fr]">
        <div>
          <Link href="/" aria-label="Atlas TV, home" className="inline-block rounded-sm">
            <Logo size={28} />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            A guide to free football and live television. Leagues and broadcasters own their pictures; we only help you find them.
          </p>
          <p className="mt-4 text-sm text-muted">
            For the ears:{" "}
            <a href={RADIO_URL} className="link">
              Atlas Radio
            </a>
          </p>
        </div>
        <nav aria-label="Pages">
          <h2 className={heading}>Atlas TV</h2>
          <ul className={links}>
            {[...BROWSE_NAV, ...ABOUT_NAV, ...LEGAL_NAV].map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Leagues" className="sm:col-span-2 lg:col-span-1">
          <h2 className={heading}>Leagues and broadcasters</h2>
          <ul className={`${links} grid grid-cols-2 gap-x-6 space-y-0 sm:grid-cols-3 [&>li]:mb-2`}>
            {LEAGUES.map((l) => (
              <li key={l.slug}>
                <Link href={`/league/${l.slug}`} prefetch={false}>
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="shell mt-12">
        <p className="border-t border-line pt-5 text-sm text-muted">
          Live television comes from the broadcasters’ own servers, other videos from YouTube, silent classics from the{" "}
          <a href="https://archive.org" rel="noopener" target="_blank" className="link">
            Internet Archive
          </a>
          , channel listings from the public-domain{" "}
          <a href="https://github.com/iptv-org/database" rel="noopener" target="_blank" className="link">
            iptv-org directory
          </a>{" "}
          and planned fixtures from{" "}
          <a href="https://github.com/openfootball" rel="noopener" target="_blank" className="link">
            openfootball
          </a>
          . All trademarks belong to their owners. Atlas TV is not connected with any league or broadcaster.
        </p>
      </div>
    </footer>
  );
}
