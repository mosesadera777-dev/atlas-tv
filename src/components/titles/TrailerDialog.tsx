"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { embedUrl } from "@/lib/youtube";
import { stop } from "@/store/player";

/** YouTube's own player over the page. The video is there only while the dialog is open. */
export default function TrailerDialog({ trailers, title, onClose }: { trailers: { id: string; name: string }[]; title: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0);
  useEffect(() => {
    // Two sounds at once help nobody.
    stop();
    const box = dialog.current;
    box?.showModal();
    return () => box?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={`Trailer: ${title}`}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      className="m-auto w-[min(64rem,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-lg border border-line-strong bg-surface p-0 text-ink backdrop:bg-black/80"
    >
      <div className="flex items-center gap-3 py-2 pl-4 pr-2">
        <p className="min-w-0 flex-1 truncate font-semibold">{trailers[at].name}</p>
        <button type="button" onClick={() => dialog.current?.close()} className="key-flat" aria-label="Close the trailer">
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      <iframe
        key={trailers[at].id}
        src={embedUrl(trailers[at].id, window.location.origin)}
        title={trailers[at].name}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="block aspect-video w-full bg-black"
      />
      {trailers.length > 1 && (
        <div className="flex gap-2 overflow-x-auto p-3">
          {trailers.map((t, i) => (
            <button key={t.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={`key max-w-56 shrink-0 ${i === at ? "key-on" : ""}`}>
              <span className="truncate">{t.name}</span>
            </button>
          ))}
        </div>
      )}
    </dialog>
  );
}
