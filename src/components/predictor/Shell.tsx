import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import { PREDICTOR_LEAGUES, predictorPath } from "@/content/predictor";
import { breadcrumbList } from "@/lib/jsonld";
import TelegramLinks from "./TelegramLinks";

const TABS = [
  ...PREDICTOR_LEAGUES.map((l) => ({ href: predictorPath(l.slug), label: l.name })),
  { href: "/predictor/slips", label: "Slips and record" },
  { href: "/predictor/jackpot", label: "Jackpot sheet" },
  { href: "/predictor/method", label: "How good is it?" },
];

/** Frame of every predictor page: title, tabs and the small print. */
export default function Shell({ path, title, lead, children }: { path: string; title: string; lead: React.ReactNode; children: React.ReactNode }) {
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Predictor", path: "/predictor" },
    ...(path === "/predictor" ? [] : [{ name: TABS.find((t) => t.href === path)!.label, path }]),
  ];
  return (
    <div className="shell pt-8 sm:pt-12">
      <JsonLd graph={[breadcrumbList(crumbs)]} />
      <Breadcrumbs crumbs={crumbs} />
      <header className="mt-6 max-w-3xl">
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">{title}</h1>
        <p className="mt-5 text-lg leading-relaxed">{lead}</p>
        <TelegramLinks />
      </header>
      <nav aria-label="Predictor" className="mt-8">
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
          {TABS.map((t) => (
            <li key={t.href}>
              <Link href={t.href} prefetch={false} aria-current={t.href === path ? "page" : undefined} className={`key ${t.href === path ? "key-on" : ""}`}>
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {children}
      <p className="mt-16 max-w-[75ch] border-t border-line pt-5 text-sm leading-relaxed text-muted">
        These are estimates from past scores, for interest and not as betting advice. They know nothing of injuries, line-ups or the weather.
        Bookmakers usually know more, so do not expect to earn money with them. Gambling is for adults only; if it stops being fun,{" "}
        <a href="https://www.gamblingtherapy.org" target="_blank" rel="noopener" className="link">
          Gambling Therapy
        </a>{" "}
        gives free help in many languages. Results come from openfootball (public domain) and, where available, the Football-Data.org API.
      </p>
    </div>
  );
}
