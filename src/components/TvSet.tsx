"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink, Loader2, Maximize2, Minimize2, Radio, RotateCcw, SkipBack, SkipForward, X } from "lucide-react";
import { getLeague } from "@/content/leagues";
import { archiveUrl, onArchive } from "@/lib/archive";
import { onDailymotion, playerUrl } from "@/lib/dailymotion";
import { getCountry } from "@/lib/countries";
import { cannotPlay, doubt, ended, failed, neighbor, placeOf, play, setSize, step, stop, usePlayer, type Item } from "@/store/player";
import CinemaRoom, { OnScreen } from "./CinemaRoom";
import FavoriteButton from "./FavoriteButton";
import ShareButton from "./ShareButton";
import { showTwitch } from "@/lib/twitch";
import { STATIONS } from "@/content/stations";
import { withBase } from "@/config/site";
import type { LiveNow } from "@/lib/on-air";
import { embedUrl, isGone, isRefused, liveUrl, programsUrl, watchForErrors } from "@/lib/youtube";

/** Seconds until the next channel comes by itself, and how often in a row, so that nobody is sent around for ever. */
const WAIT = 8;
const IN_A_ROW = 4;
let skipped = 0;

/** A broadcaster's own HLS stream, straight from its server. */
function Stream({ item }: { item: Extract<Item, { kind: "channel" }> }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    let gone = false;
    let undo = () => {};
    const fail = () => !gone && failed();
    const status = (next: "playing" | "paused" | "loading") => () => !gone && usePlayer.getState().status !== "error" && usePlayer.setState({ status: next });
    const on: [string, () => void][] = [
      [
        "playing",
        () => {
          skipped = 0;
          status("playing")();
        },
      ],
      ["pause", status("paused")],
      ["waiting", status("loading")],
    ];
    on.forEach(([name, fn]) => el.addEventListener(name, fn));
    // A stream that shows nothing for this long is not going to.
    const patience = setTimeout(() => el.readyState < 2 && fail(), 18_000);

    // Most radio stations send one endless sound file.
    const direct = item.radio && !item.url.includes(".m3u8");
    /** Chrome, Edge and Safari can play these streams themselves, also from servers that do not let scripts read them. */
    const own = () => {
      if (gone) return;
      if (!direct && !el.canPlayType("application/vnd.apple.mpegurl")) return fail();
      el.addEventListener("error", fail);
      el.src = item.url;
      void el.play().catch(() => {});
    };
    if (item.native || direct) own();
    else void import("hls.js").then(({ default: Hls }) => {
      if (gone) return;
      if (Hls.isSupported()) {
        const hls = new Hls({ manifestLoadingTimeOut: 12_000, manifestLoadingMaxRetry: 1 });
        let again: ReturnType<typeof setTimeout> | undefined;
        undo = () => {
          clearTimeout(again);
          hls.destroy();
        };
        let tries = 0;
        let repaired = false;
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (!data.fatal) return;
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !repaired) {
            repaired = true;
            hls.recoverMediaError();
          } else if (data.details === Hls.ErrorDetails.MANIFEST_LOAD_ERROR && !data.response?.code && tries < 3) {
            // No server at all. Some broadcasters send every request to another of their servers, so asking again helps.
            tries++;
            again = setTimeout(() => hls.loadSource(item.url), 500);
          } else if (data.type === Hls.ErrorTypes.NETWORK_ERROR && !data.response?.code) {
            // A refusal without a number is one to scripts.
            hls.destroy();
            own();
          } else fail();
        });
        hls.on(Hls.Events.MANIFEST_PARSED, () => void el.play().catch(() => {})); // a blocked start leaves the play button
        hls.loadSource(item.url);
        hls.attachMedia(el);
      } else own();
    }, fail);

    return () => {
      gone = true;
      clearTimeout(patience);
      on.forEach(([name, fn]) => el.removeEventListener(name, fn));
      undo();
      el.removeEventListener("error", fail);
      el.removeAttribute("src");
      el.load();
    };
  }, [item.url, item.native, item.radio]);

  return <video ref={video} controls playsInline aria-label={item.name} />;
}

function Trouble({ item }: { item: Extract<Item, { kind: "channel" }> }) {
  const [left, setLeft] = useState<number | null>(null);
  const isRadio = item.radio === true;
  // Without a list, as from the dial, only on to another channel of the same country.
  useEffect(() => {
    if (isRadio || skipped >= IN_A_ROW) return;
    let gone = false;
    void neighbor(1).then((next) => !gone && next && (next.country === item.country || usePlayer.getState().list?.includes(next)) && setLeft(WAIT));
    return () => {
      gone = true;
    };
  }, [isRadio, item.country]);
  useEffect(() => {
    if (left === null) return;
    const timer = setTimeout(() => {
      if (left > 1) return setLeft(left - 1);
      skipped++;
      void step(1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [left]);
  return (
    <div data-trouble className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-[#07090c] p-4 text-center text-[#eaf0f6]">
      <p className="max-w-[40ch] text-sm sm:text-base">
        <strong className="font-semibold">{item.name} isn’t {item.radio ? "playing" : "showing"} here right now.</strong> It may be off the air, blocked in your
        country, or only allowed on its own website.
      </p>
      {left !== null && (
        <p className="flex flex-wrap items-center justify-center gap-x-3 text-sm">
          <span aria-hidden="true">Next channel in {left} s</span>
          <span className="sr-only">The next channel starts by itself in {WAIT} seconds.</span>
          <button type="button" className="min-h-9 underline underline-offset-4" onClick={() => setLeft(null)}>
            Stay here
          </button>
        </p>
      )}
      <p className="dark flex flex-wrap justify-center gap-2">
        {!item.radio && (
          <button type="button" className="key text-ink" onClick={() => void step(1)}>
            <ChevronDown className="size-4" aria-hidden="true" />
            Next channel
          </button>
        )}
        <button type="button" className="key text-ink" onClick={() => play(item, usePlayer.getState().size)}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Try again
        </button>
        {/^https?:\/\//.test(item.site) && (
          <a href={item.site} target="_blank" rel="noopener noreferrer" className="key text-ink">
            Its website
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        )}
      </p>
    </div>
  );
}

/** A station at YouTube: what it has on now, else its newest broadcasts, else its newest programs, one after the other. */
function AtYouTube({ item }: { item: Extract<Item, { kind: "channel" }> }) {
  const [src, setSrc] = useState<string | null>(null);
  const [inList, setInList] = useState(false);
  useEffect(() => {
    let gone = false;
    const { origin } = window.location;
    fetch(withBase(`/api/live-now/${item.tube}`), { signal: AbortSignal.timeout(10_000) })
      .then((res) => (res.ok ? (res.json() as Promise<LiveNow>) : Promise.reject(new Error(String(res.status)))))
      .then(
        (now) => {
          if (gone) return;
          if (!now.video) return usePlayer.setState({ status: "error" });
          setInList(!!now.more);
          setSrc(embedUrl(now.video, origin, 0, now.more));
          usePlayer.setState({ status: "playing", recorded: now.live ? null : now.posted ? { what: "programs", at: now.posted } : { what: "broadcasts", at: now.ended ?? "" } });
        },
        // Without an answer, YouTube's player looks for itself what there is.
        () => {
          if (gone) return;
          setInList(!item.video);
          setSrc(item.video ? embedUrl(item.video, origin) : programsUrl(item.tube!, origin));
          usePlayer.setState({ status: "playing", recorded: item.video ? null : { what: "programs", at: "" } });
        }
      );
    return () => {
      gone = true;
    };
  }, [item.tube, item.video]);
  if (src === null) return <Loader2 className="absolute left-1/2 top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 animate-spin text-white" aria-hidden="true" />;
  // A broadcaster that starts its live stream anew gives it a new address. Then its channel is asked for what is on now.
  const again = liveUrl(item.tube!, window.location.origin);
  const gone = () => {
    if (src === again) return usePlayer.setState({ status: "error" });
    setInList(false);
    setSrc(again);
    usePlayer.setState({ recorded: null });
  };
  return <YouTubeVideo item={item} src={src} inList={inList} onGone={gone} />;
}

/** YouTube's own player, inside our page. Only opened after a click, so the page's address is known. */
function YouTubeVideo({ item, src = embedUrl(item.id, window.location.origin), inList = false, onGone }: { item: Exclude<Item, { kind: "room" }>; src?: string; inList?: boolean; onGone?: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });
  useEffect(() => {
    if (!frame.current) return;
    return watchForErrors(
      frame.current,
      (code) => {
        if (isGone(code)) (gone.current ?? (() => cannotPlay(item.id)))();
        else if (isRefused(code)) doubt(item.id);
      },
      () => ended(item.id),
      inList
    );
  }, [item.id, src, inList]);
  return (
    <iframe
      key={src}
      ref={frame}
      title={item.name}
      src={src}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}

/** Twitch's own player, for broadcasters whose website shows them there. */
function TwitchVideo({ name, channel }: { name: string; channel: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let gone = false;
    const say = (status: "playing" | "error") => !gone && usePlayer.setState({ status });
    showTwitch(el, channel, say).catch(() => say("error"));
    return () => {
      gone = true;
      el.replaceChildren();
    };
  }, [channel]);
  return <div ref={box} role="group" aria-label={name} className="absolute inset-0" />;
}

/** The own player of the Internet Archive or Dailymotion, inside our page. */
function OtherVideo({ item }: { item: Extract<Item, { kind: "video" }> }) {
  return <iframe title={item.name} src={onArchive(item.id) ? archiveUrl(item.id) : playerUrl(item.id)} allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;
}

/** In place of YouTube's message, which sends people away. */
function NotHere() {
  return (
    <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-[#07090c] p-4 text-center text-[#eaf0f6]">
      <p className="max-w-[40ch] text-sm sm:text-base">
        <strong className="font-semibold">This video is no longer there.</strong> Its owner removed it, so we took it off your list.
      </p>
      <p className="dark">
        <button type="button" className="key text-ink" onClick={stop}>
          Choose another video
        </button>
      </p>
    </div>
  );
}

/** Lives in the layout, so the picture keeps going while people browse. */
export default function TvSet() {
  const { current, status, size, turn, doubt: refused, queue, spare, recorded } = usePlayer();
  const place = placeOf({ current, queue });
  const box = useRef<HTMLElement>(null);
  const stage = size === "stage";
  const open = current !== null;

  useEffect(() => {
    if (!open || !stage) return;
    const before = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    box.current?.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) setSize("dock");
      else if (e.key === "PageDown" || e.key === "PageUp") {
        e.preventDefault();
        void step(e.key === "PageDown" ? 1 : -1);
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      root.style.overflow = "";
      document.removeEventListener("keydown", key);
      before?.focus?.({ preventScroll: true });
    };
  }, [open, stage]);

  if (!current) return null;
  const radio = current.kind === "channel" && current.radio === true;
  const isStation = STATIONS.some((s) => s.id === current.id); // not in the list of channels
  const from = current.kind === "video" ? (current.from ?? getLeague(current.league)?.name) : current.kind === "channel" ? getCountry(current.country)?.name : null;

  return (
    <section ref={box} aria-label="Player" className={`tv ${stage ? "tv-stage dark" : "tv-dock"}`}>
      <div className="flex items-center gap-1 py-1 pl-3.5 pr-1">
        <div className="min-w-0 flex-1">
          <p className={`truncate font-semibold leading-tight ${stage ? "" : "text-sm"}`}>{current.name}</p>
          <p className="flex items-center gap-2 truncate text-xs text-muted">
            {current.kind === "channel" && (
              <span aria-hidden="true" className={`lamp ${status === "playing" ? (recorded === null ? "lamp-on" : "") : status === "error" ? "lamp-error" : status === "loading" ? "lamp-busy" : ""}`} />
            )}
            {current.kind === "room" ? <OnScreen room={current.id} /> : from}
          </p>
        </div>
        {current.kind === "channel" && !radio && (
          <>
            {stage && !isStation && (
              <>
                <ShareButton id={current.id} name={current.name} />
                <FavoriteButton id={current.id} name={current.name} />
              </>
            )}
            <button type="button" className="key-flat max-sm:hidden" onClick={() => void step(-1)} aria-label="Previous channel" title="Previous channel">
              <ChevronUp className="size-5" aria-hidden="true" />
            </button>
            <button type="button" className="key-flat" onClick={() => void step(1)} aria-label="Next channel" title="Next channel">
              <ChevronDown className="size-5" aria-hidden="true" />
            </button>
          </>
        )}
        {place.at >= 0 && (
          <>
            <button type="button" className="key-flat" disabled={place.at === 0} onClick={() => void step(-1)} aria-label="Previous episode" title="Previous episode">
              <SkipBack className="size-4" aria-hidden="true" />
            </button>
            <button type="button" className="key-flat" disabled={place.at === place.of - 1} onClick={() => void step(1)} aria-label="Next episode" title="Next episode">
              <SkipForward className="size-4" aria-hidden="true" />
            </button>
          </>
        )}
        <button type="button" data-first className="key-flat" onClick={() => setSize(stage ? "dock" : "stage")} aria-label={stage ? "Make small and keep browsing" : "Make large"} title={stage ? "Make small and keep browsing" : "Make large"}>
          {stage ? <Minimize2 className="size-5" aria-hidden="true" /> : <Maximize2 className="size-4" aria-hidden="true" />}
        </button>
        <button type="button" className="key-flat" onClick={stop} aria-label="Turn off" title="Turn off">
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div className={`tv-picture ${radio ? "tv-sound" : ""}`}>
        {current.kind === "room" ? (
          <CinemaRoom key={`${current.id} ${turn}`} room={current.id} />
        ) : current.kind === "video" ? (
          status === "error" ? <NotHere /> : onArchive(current.id) || onDailymotion(current.id) ? <OtherVideo key={turn} item={current} /> : <YouTubeVideo key={turn} item={current} />
        ) : status === "error" && (spare || !current.url) ? (
          <Trouble key={turn} item={current} />
        ) : current.twitch ? (
          <TwitchVideo key={turn} name={current.name} channel={current.twitch} />
        ) : spare || !current.url ? (
          <AtYouTube key={turn} item={current} />
        ) : (
          <>
            <Stream key={turn} item={current} />
            {radio && status !== "loading" && status !== "error" && (
              <p className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2.5 px-3.5 pt-4 text-sm text-[#eaf0f6]">
                <Radio className="size-5 shrink-0" aria-hidden="true" />
                Sound only. Keep it on while you follow the scores.
              </p>
            )}
            {status === "loading" && <Loader2 className="pointer-events-none absolute left-1/2 top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 animate-spin text-white" aria-hidden="true" />}
            {status === "error" && <Trouble key={turn} item={current} />}
          </>
        )}
      </div>
      {recorded !== null && (
        <p role="status" className="px-3.5 py-2.5 text-sm leading-snug">
          {current.name} is not live here. You see its newest {recorded.what}
          {recorded.at && `, starting with the one from ${new Date(recorded.at).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`}.
        </p>
      )}
      {refused && (
        <div role="status" className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3.5 py-2.5 text-sm leading-snug">
          <p className="min-w-0 flex-[1_1_16rem]">
            Does YouTube ask you to sign in? Turn off your VPN and reload the page, or sign in once. Otherwise this video is closed to your
            country, so choose another.
          </p>
          {current.kind === "channel" && (
            <button type="button" className="key" onClick={() => void step(1)}>
              <ChevronDown className="size-4" aria-hidden="true" />
              Next channel
            </button>
          )}
        </div>
      )}
    </section>
  );
}
