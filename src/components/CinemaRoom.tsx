"use client";

import { useEffect, useRef, useState } from "react";
import { archiveUrl, onArchive } from "@/lib/archive";
import { programme, shortTitle, type Film, type Showing } from "@/lib/cinema";
import { roomFilms } from "@/lib/room-films";
import { embedUrl, isGone, isRefused, watchForErrors } from "@/lib/youtube";
import { usePlayer } from "@/store/player";

export const hour = (at: number) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** The film that a room shows, changing by itself when the next one starts. */
export function useShowing(room: string, length = 2): Showing[] {
  const [{ films, start }, setFilms] = useState<{ films: Film[]; start: number }>({ films: [], start: 0 });
  const [list, setList] = useState<Showing[]>([]);
  useEffect(() => {
    let here = true;
    roomFilms(room).then((f) => here && setFilms(f), () => {});
    return () => {
      here = false;
    };
  }, [room]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const look = () => {
      const now = programme(films, Date.now(), length, start);
      setList(now);
      if (now[0]) timer = setTimeout(look, now[0].to - Date.now() + 50);
    };
    look();
    // A sleeping phone also stops the timer.
    const wake = () => {
      if (document.visibilityState !== "visible") return;
      clearTimeout(timer);
      look();
    };
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [films, start, length]);
  return list;
}

export function OnScreen({ room }: { room: string }) {
  const [now, next] = useShowing(room);
  if (!now) return null;
  return (
    <span className="truncate">
      <bdi>{shortTitle(now.film.title)}</bdi>
      {next && `, then at ${hour(next.from)}: ${shortTitle(next.film.title)}`}
    </span>
  );
}

/** The own player of YouTube or the Internet Archive, opened at the scene that the room has reached. */
export default function CinemaRoom({ room }: { room: string }) {
  const [now, next] = useShowing(room);
  if (!now) return null;
  return <Screen key={now.film.id + now.from} now={now} next={next} />;
}

function Screen({ now, next }: { now: Showing; next?: Showing }) {
  const frame = useRef<HTMLIFrameElement>(null);
  // Worked out once: a new address would start the film again.
  const [src] = useState(() => {
    const at = Math.min((Date.now() - now.from) / 1000, now.film.seconds - 1);
    return onArchive(now.film.id) ? archiveUrl(now.film.id, at) : embedUrl(now.film.id, window.location.origin, at);
  });
  const youtube = !onArchive(now.film.id);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!frame.current || !youtube) return;
    return watchForErrors(frame.current, (code) => {
      if (isGone(code)) setGone(true);
      else if (isRefused(code)) usePlayer.setState({ doubt: true });
    });
  }, [youtube]);
  // The message about one film must not stay for the next.
  useEffect(() => () => usePlayer.setState({ doubt: false }), []);
  if (gone)
    return (
      <p role="alert" className="absolute inset-0 flex items-center justify-center bg-[#07090c] p-4 text-center text-[#eaf0f6]">
        This film was taken down by its owner.{next && ` The next one starts at ${hour(next.from)}.`}
      </p>
    );
  return (
    <iframe
      ref={frame}
      title={now.film.title}
      src={src}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}
