"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { SITE_NAME } from "@/config/site";
import { formatDate, inWords } from "@/lib/format";
import { getCountry } from "@/lib/countries";
import { backdropSet, isShow, pictureUrl, yearOf, type TitleDetail } from "@/lib/titles";
import { OFFER, type Offer } from "@/lib/streaming";
import { useTitles } from "@/lib/use-titles";
import Breadcrumbs from "../Breadcrumbs";
import Credit from "./Credit";
import Episodes from "./Episodes";
import Picture from "./Picture";
import Poster, { POSTER_STRIP, Rating } from "./Poster";
import TrailerDialog from "./TrailerDialog";
import Trouble from "./Trouble";
import WatchHere from "./WatchHere";

const length = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`);

function Shape() {
  return (
    <div role="status" className="shell pt-8 sm:pt-12">
      <span className="sr-only">Loading</span>
      <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
        <div className="aspect-video max-h-[32rem] w-full rounded-lg bg-sunken" />
        <div className="mt-6 grid gap-6 sm:grid-cols-[13rem_minmax(0,1fr)]">
          <div className="aspect-[2/3] w-40 rounded-lg bg-sunken sm:w-full" />
          <div className="space-y-3">
            <div className="h-10 w-2/3 rounded-sm bg-sunken" />
            <div className="h-4 w-1/2 rounded-sm bg-sunken" />
            <div className="h-4 w-full rounded-sm bg-sunken" />
            <div className="h-4 w-5/6 rounded-sm bg-sunken" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Straight to the title at each service. */
function Offers({ offers, country }: { offers: Offer[]; country?: string }) {
  const name = country && getCountry(country)?.name;
  const free = offers.filter((o) => o.type === "free");
  const paid = offers.filter((o) => o.type !== "free");
  return (
    <div className="mt-6">
      {free.length > 0 && (
        <>
          <ul className="flex flex-wrap gap-2">
            {free.map((o) => (
              <li key={o.service}>
                <a href={o.link} target="_blank" rel="noopener" className="key key-main h-auto min-h-12 gap-2 whitespace-normal px-5 py-2">
                  <Play className="size-4 shrink-0" fill="currentColor" aria-hidden="true" /> Watch free on {o.service}
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted">Opens the service{name && `, for ${name}`}. It may show advertisements or ask for a free account.</p>
        </>
      )}
      {paid.length > 0 && <h2 className={`text-sm font-semibold ${free.length > 0 ? "mt-6" : ""}`}>Watch it at the service{name && ` (${name})`}</h2>}
      <ul className="mt-2 flex flex-wrap gap-2">
        {paid.map((o) => (
          <li key={o.service + o.type}>
            <a href={o.link} target="_blank" rel="noopener" className="key h-auto min-h-11 gap-1.5 whitespace-normal py-2">
              {o.service}
              <span className="font-normal text-muted">{o.price ? `${OFFER[o.type]}, ${o.price}` : OFFER[o.type]}</span>
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function View({ t, stream }: { t: TitleDetail; stream?: TitleDetail }) {
  const [trailer, setTrailer] = useState(false);
  const [broken, setBroken] = useState(false);
  const year = yearOf(t);
  useEffect(() => {
    const before = document.title;
    document.title = `${t.title}${year ? ` (${year})` : ""} | ${SITE_NAME}`;
    return () => {
      document.title = before;
    };
  }, [t.title, year]);
  const country = t.where && getCountry(t.where.country)?.name;
  const ways = t.where ? ([["Free", t.where.free], ["With a subscription", t.where.subscription], ["To rent or buy", t.where.rent]] as const).filter(([, l]) => l.length > 0) : [];
  const facts = [t.date && (t.date.length === 4 ? t.date : formatDate(t.date)), t.minutes && length(t.minutes), t.on, t.status].filter(Boolean);
  const from = t.offers ? t : stream;
  const offers = from?.offers ?? [];
  const banner = t.backdrop && !broken;
  return (
    <div className="shell pt-8 sm:pt-12">
      <Breadcrumbs crumbs={[{ name: "Home", path: "/" }, { name: "Discover", path: "/discover" }, { name: t.title, path: "/title" }]} />
      {banner && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={pictureUrl(t.backdrop!, "original")}
          srcSet={backdropSet(t.backdrop!)}
          sizes="(min-width: 76rem) 72rem, 100vw"
          alt=""
          fetchPriority="high"
          onError={() => setBroken(true)}
          className="mt-6 aspect-video max-h-[32rem] w-full rounded-lg bg-sunken object-cover"
        />
      )}
      <div className={`relative grid gap-x-8 gap-y-5 sm:grid-cols-[13rem_minmax(0,1fr)] ${banner ? "mt-6" : "mt-8"}`}>
        <Picture name={t.poster} size="poster" eager className={`aspect-[2/3] w-36 rounded-lg border border-line sm:w-full ${banner ? "max-sm:-mt-24 max-sm:ml-4 sm:-mt-28 sm:ml-0 lg:-mt-32" : ""}`} />
        <div className="min-w-0">
          <h1 className="display break-words text-4xl sm:text-5xl">
            <bdi>{t.title}</bdi>
          </h1>
          {t.tagline && <p className="mt-2 text-lg text-muted">{t.tagline}</p>}
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
            <Rating value={t.rating} />
            {facts.map((f) => (
              <span key={String(f)}>{f}</span>
            ))}
          </p>
          {t.genres.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Genres">
              {t.genres.map((g) => (
                <li key={g} className="rounded-sm border border-line px-2.5 py-1 text-sm">
                  {t.kind === "show" || t.kind === "stream" ? (
                    g
                  ) : (
                    <Link href={`/discover?tab=${t.kind === "tv" ? "tv" : "movies"}&genre=${encodeURIComponent(g)}`} prefetch={false} className="hover:underline">
                      {g}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-5 max-w-[68ch] leading-relaxed">{t.about ?? "Nobody has written what it is about yet."}</p>
          <WatchHere kind={t.kind} id={t.id} />
          {t.trailers.length > 0 && (
            <button type="button" onClick={() => setTrailer(true)} className="key mt-6 min-h-11 px-5">
              <Play className="size-4" fill="currentColor" aria-hidden="true" /> Watch the trailer
            </button>
          )}
          {offers.length > 0 && <Offers offers={offers} country={from?.offersIn} />}
          {ways.length > 0 && offers.length === 0 && (
            <dl className="mt-6 space-y-1 text-sm">
              <dt className="font-semibold">Where to watch{country && ` in ${country}`}</dt>
              {ways.map(([name, list]) => (
                <dd key={name} className="text-muted">
                  {name}: {inWords([...list])}
                </dd>
              ))}
              {t.where?.link && (
                <dd>
                  <a href={t.where.link} target="_blank" rel="noopener" className="link">
                    Links to these services, at TMDB
                  </a>
                </dd>
              )}
            </dl>
          )}
        </div>
      </div>
      {isShow(t) && t.seasons.length > 0 && <Episodes title={t} seasons={t.seasons} />}
      {t.cast.length > 0 && (
        <section aria-labelledby="cast" className="mt-14">
          <h2 id="cast" className="display mb-5 text-3xl sm:text-4xl">
            Cast
          </h2>
          <ul className={`${POSTER_STRIP} [&>*]:w-28! sm:[&>*]:w-32!`} tabIndex={0} aria-label="Cast">
            {t.cast.map((c, i) => (
              <li key={i} className="text-sm">
                <Picture name={c.photo} size="small" person className="mb-2 aspect-[4/5] w-full rounded-lg object-top" />
                <span className="block font-semibold leading-snug">{c.name}</span>
                {c.as && <span className="line-clamp-2 text-muted">{c.as}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {t.similar.length > 0 && (
        <section aria-labelledby="similar" className="mt-14">
          <h2 id="similar" className="display mb-5 text-3xl sm:text-4xl">
            More like this
          </h2>
          <div className={POSTER_STRIP} tabIndex={0} role="group" aria-label="More like this">
            {t.similar.map((s) => (
              <Poster key={`${s.kind}${s.id}`} title={s} />
            ))}
          </div>
        </section>
      )}
      <Credit where={ways.length > 0 && offers.length === 0} streaming={from !== undefined} titles={t.kind !== "stream"} />
      {trailer && <TrailerDialog trailers={t.trailers} title={t.title} onClose={() => setTrailer(false)} />}
    </div>
  );
}

/** /title?movie=ID, ?tv=ID, ?show=ID or ?stream=ID. One page for all of them, because the site itself is made of plain files. */
export default function TitleView() {
  const params = useSearchParams();
  const kind = (["movie", "tv", "show", "stream"] as const).find((k) => /^\d{1,10}$/.test(params.get(k) ?? ""));
  const path = kind ? `${kind}/${params.get(kind)}` : null;
  const { data, trouble, again } = useTitles<TitleDetail>(path);
  // Extra: without an answer the page simply has no such links.
  const { data: stream } = useTitles<TitleDetail>(kind !== "stream" && /^\d{1,10}$/.test(params.get("on") ?? "") ? `stream/${params.get("on")}` : null);
  if (!path || trouble)
    return (
      <div className="shell pt-8 sm:pt-12">
        <h1 className="display mb-6 text-4xl">Movies and TV shows</h1>
        <Trouble kind={trouble ?? "not_found"} again={again} />
        {kind && <WatchHere kind={kind} id={Number(params.get(kind))} />}
        <p className="mt-6">
          <Link href="/discover" className="link">
            Go to the search
          </Link>
        </p>
      </div>
    );
  return data ? <View key={path} t={data} stream={stream} /> : <Shape />;
}
export { Shape as TitleShape };
