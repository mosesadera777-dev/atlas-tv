"use client";

import { BASE_PATH, withBase } from "@/config/site";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getCountry } from "@/lib/countries";
import { longitudeToX, type DialFace } from "@/lib/dial";
import { leanFor } from "@/lib/globe";
import { homeCity } from "@/lib/home-city";
import { gsap, motionAllowed, MOTION_OK, useGSAP } from "@/lib/motion";
import type { Channel } from "@/lib/channel-rules";
import { firstOf } from "@/lib/main-stations";
import { askReception, reception } from "@/lib/use-stations";
import { playChannel, setSize, usePlayer, type Item } from "@/store/player";
import Dial from "./Dial";
import GlobeDrawing from "./GlobeDrawing";
import type { GlobeScene } from "./globe-scene";
import Readout from "./Readout";
import { createTuner, type Tuner, type View } from "./tuner";

/** Where the dial stands until the page knows better: on the prime meridian, like the logo. */
const START = "GB";
const START_VIEW: View = { lon: getCountry(START)!.lon, lat: getCountry(START)!.lat };

/** What the dial plays: the first channels of every country. See src/app/dial.json. */
type DialChannels = Record<string, Channel[]>;
let loaded: DialChannels | null = null;
let loading: Promise<DialChannels> | null = null;
const loadChannels = () =>
  (loading ??= Promise.all([fetch(withBase("/dial.json")), askReception()])
    .then(async ([res]) => {
      if (!res.ok) throw new Error(String(res.status));
      return (loaded = (await res.json()) as DialChannels);
    })
    .catch((error) => {
      loading = null; // ask again next time
      throw error;
    }));

const countryOf = (item: Item | null) => (item?.kind === "channel" ? item.country : undefined);
const isOn = () => usePlayer.getState().current?.kind === "channel";

export default function Receiver({
  face,
  channels,
  busy,
  children,
}: {
  face: DialFace;
  /** Number of channels per country. */
  channels: Record<string, number>;
  /** Countries with many channels, printed brighter. */
  busy: string[];
  children: ReactNode;
}) {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const sphere = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pin = useRef<HTMLSpanElement>(null);
  const tuner = useRef<Tuner | null>(null);
  const globe = useRef<GlobeScene | null>(null);
  const hand = useRef({ id: -1, from: 0, x: 0, time: 0, speed: 0, moved: false });

  const [code, setCode] = useState(START);
  const [live, setLive] = useState(false);
  const [drawn, setDrawn] = useState<View>(START_VIEW);
  const [finding, setFinding] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  async function tuneIn(target: string) {
    setProblem(null);
    if (!loaded) {
      setFinding(true);
      try {
        await loadChannels();
      } catch {
        setProblem("The channels did not load. Check your connection and try again.");
        return;
      } finally {
        setFinding(false);
      }
      if (tuner.current?.code !== target) return; // the dial has moved on
    }
    const { own, dark } = reception();
    const channel = firstOf(loaded?.[target] ?? [], own, dark);
    if (channel) playChannel(channel, isOn() ? usePlayer.getState().size : "stage");
    else setProblem("No channel from here is on the air right now.");
  }

  // The dial, and everything that turns with it
  useEffect(() => {
    if (!strip.current || !root.current || !sphere.current) return;
    const dial = strip.current;
    const box = root.current;
    const ball = sphere.current;
    let view = START_VIEW;
    let radius = ball.clientWidth / 2;

    const show = (next: View) => {
      view = next;
      const lean = leanFor(next.lat);
      const height = Math.sin(((next.lat - lean) * Math.PI) / 180) * radius;
      if (pin.current) pin.current.style.transform = `translate(-50%,-50%) translateY(${-height}px)`;
      globe.current?.look(next.lon, lean, next.lat);
    };
    const made = createTuner({
      face,
      start: START,
      strip: dial,
      onView: show,
      onCity: (next) => {
        setCode(next);
        setProblem(null);
      },
      onRest: (next, byHand) => {
        setDrawn(view);
        if (!byHand) return;
        const country = getCountry(next);
        if (country) setAnnouncement(`${country.capital}, ${country.name}`);
        // A television that is on shows what you turn it to. One that is off stays dark.
        if (isOn() && countryOf(usePlayer.getState().current) !== next) void tuneIn(next);
      },
    });
    tuner.current = made;

    const measure = () => {
      radius = ball.clientWidth / 2;
      const needle = ball.getBoundingClientRect().left - box.getBoundingClientRect().left + radius;
      made.resize(needle, box.clientWidth);
      show(view);
      globe.current?.resize(canvas.current?.clientWidth ?? 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);

    const wheel = (e: WheelEvent) => {
      const dx = e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX;
      if (Math.abs(dx) <= Math.abs(e.deltaY) && !e.shiftKey) return; // scrolling the page
      e.preventDefault();
      made.drag(-dx);
      clearTimeout(settle);
      settle = setTimeout(() => made.release(0), 160);
    };
    let settle: ReturnType<typeof setTimeout>;
    const area = dial.parentElement!;
    area.addEventListener("wheel", wheel, { passive: false });

    // The needle follows whatever channel is on, wherever it was started.
    const unfollow = usePlayer.subscribe((s, before) => {
      const next = countryOf(s.current);
      if (next && s.current?.id !== before.current?.id && next !== made.code) made.turnTo(next);
    });
    return () => {
      clearTimeout(settle);
      unfollow();
      area.removeEventListener("wheel", wheel);
      observer.disconnect();
      made.destroy();
      tuner.current = null;
    };
    // The printed face never changes while the page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The live globe, then the first turn of the dial to where the visitor is
  useEffect(() => {
    let cancelled = false;
    let stop = () => {};
    const goHome = () => {
      if (cancelled) return;
      const playing = countryOf(usePlayer.getState().current);
      const near = homeCity(Intl.DateTimeFormat().resolvedOptions().timeZone).code;
      const home = playing ?? (channels[near] ? near : START);
      if (tuner.current?.code === START) tuner.current.turnTo(home, { slow: true });
    };

    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    // Fetched before anybody asks for it, unless every byte counts. Tuning in tries again if this fails.
    const prepare = () => void (connection?.saveData || loadChannels().catch(() => {}));
    if (!motionAllowed() || connection?.saveData) {
      const id = setTimeout(() => {
        goHome();
        prepare();
      }, 0);
      return () => clearTimeout(id);
    }

    const load = async () => {
      try {
        const { createGlobe } = await import("./globe-scene");
        if (cancelled || !canvas.current || !sphere.current) return;
        const scene = createGlobe(canvas.current);
        globe.current = scene;
        scene.resize(canvas.current.clientWidth);

        let visible = true;
        const sight = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
        sight.observe(sphere.current);
        const frame = () => {
          if (visible) scene.render(performance.now(), usePlayer.getState().status === "playing");
        };
        gsap.ticker.add(frame);
        stop = () => {
          gsap.ticker.remove(frame);
          sight.disconnect();
          scene.dispose();
          globe.current = null;
        };
        setLive(true);
      } catch {
        /* no WebGL: the drawing stays */
      }
      goHome();
      prepare();
    };
    // The headline and the links come first. Three.js can wait for a quiet moment.
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 300));
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => void load(), { timeout: 2000 });
    return () => {
      cancelled = true;
      cancelIdle(id);
      stop();
    };
    // The list of channels never changes while the page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        // The dial light comes up, and the globe sets behind the dial as the page scrolls on.
        gsap.from(".receiver-dial", { "--light": 0.25, duration: 1.4, ease: "power1.inOut" });
        gsap.from(".needle", { scaleY: 0, transformOrigin: "50% 0%", duration: 0.7, stagger: 0.08, ease: "power3.inOut" });
        gsap.to(sphere.current, {
          yPercent: 22,
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
        });
      });
    },
    { scope: root }
  );

  function down(e: PointerEvent) {
    if (e.button !== 0) return;
    hand.current = { id: e.pointerId, from: e.clientX, x: e.clientX, time: e.timeStamp, speed: 0, moved: false };
  }
  function move(e: PointerEvent<HTMLElement>) {
    const h = hand.current;
    if (h.id !== e.pointerId) return;
    if (!h.moved) {
      if (Math.abs(e.clientX - h.from) < 6) return;
      h.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const dx = e.clientX - h.x;
    const dt = Math.max(1, e.timeStamp - h.time);
    h.speed = h.speed * 0.6 + (dx / dt) * 0.4;
    h.x = e.clientX;
    h.time = e.timeStamp;
    tuner.current?.drag(dx);
  }
  function up(e: PointerEvent) {
    const h = hand.current;
    if (h.id !== e.pointerId) return;
    h.id = -1;
    if (h.moved) tuner.current?.release(e.timeStamp - h.time > 90 ? 0 : h.speed);
  }
  const turning = { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up };

  function pick(e: MouseEvent) {
    const link = (e.target as Element).closest<HTMLAnchorElement>("a[data-city]");
    const dragged = hand.current.moved;
    hand.current.moved = false;
    if (dragged) return e.preventDefault();
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // "open in a new tab" and the like
    e.preventDefault();
    const target = link.dataset.city!;
    // The first click turns the dial. On the tuned city, or from the keyboard or a screen
    // reader, it is a link like any other. The router keeps the picture going.
    // The address in the page has the folder of the site in front already, and the router adds it once more.
    if (e.detail === 0 || target === tuner.current?.code) router.push(link.getAttribute("href")!.slice(BASE_PATH.length));
    else tuner.current?.turnTo(target, { byHand: true });
  }

  /** Cursor position on the globe, in radii from its center. */
  function hover(e: PointerEvent) {
    if (e.pointerType !== "mouse" || !globe.current || !sphere.current) return;
    const box = sphere.current.getBoundingClientRect();
    const r = box.width / 2;
    globe.current.point({ x: (e.clientX - box.left) / r - 1, y: 1 - (e.clientY - box.top) / r });
  }

  function tune() {
    const { current, status } = usePlayer.getState();
    if (countryOf(current) === code && status !== "error") setSize("stage");
    else void tuneIn(code);
  }

  return (
    <section ref={root} aria-label="World receiver" className="dark receiver" onPointerMove={hover} onPointerLeave={() => globe.current?.point(null)}>
      <div className="receiver-top">
        <div className="receiver-text">{children}</div>
        <div className="receiver-sky" {...turning}>
          <div ref={sphere} className="receiver-globe">
            <div className={`absolute inset-0 transition-opacity duration-700 ${live ? "opacity-0" : ""}`}>
              <GlobeDrawing lon={drawn.lon} lat={drawn.lat} />
            </div>
            <canvas ref={canvas} aria-hidden="true" className={`transition-opacity duration-700 ${live ? "" : "opacity-0"}`} />
            <span ref={pin} className="receiver-pin" aria-hidden="true" />
          </div>
          <span className="needle needle-top" aria-hidden="true" />
        </div>
      </div>

      <Readout
        code={code}
        channels={channels[code] ?? 0}
        finding={finding}
        problem={problem}
        onStep={(direction) => tuner.current?.step(direction)}
        onTune={tune}
      />

      <nav
        aria-label="Tuning dial: capitals from west to east"
        className="receiver-dial"
        {...turning}
        onClickCapture={pick}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          tuner.current?.step(e.key === "ArrowLeft" ? -1 : 1, true);
        }}
      >
        <div ref={strip} className="receiver-strip" style={{ transform: `translate3d(${-longitudeToX(face.scale, START_VIEW.lon)}px,0,0)` }}>
          <Dial face={face} start={longitudeToX(face.scale, START_VIEW.lon)} busy={busy} />
        </div>
        <span className="needle" aria-hidden="true" />
      </nav>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </section>
  );
}
