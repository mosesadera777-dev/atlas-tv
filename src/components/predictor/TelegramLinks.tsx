"use client";

import { withBase } from "@/config/site";
import { useEffect, useState } from "react";
import { Send } from "lucide-react";

/** Links to the channel and the bot. Invisible until they exist. */
export default function TelegramLinks() {
  const [about, setAbout] = useState<{ channel: string | null; bot: string | null } | null>(null);
  useEffect(() => {
    const control = new AbortController();
    fetch(withBase("/api/telegram"), { signal: control.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then(setAbout)
      .catch(() => {});
    return () => control.abort();
  }, []);
  if (!about?.bot) return null;
  const links = [...(about.channel ? [{ name: about.channel, label: "Daily picks on Telegram" }] : []), { name: about.bot, label: "Ask the bot" }];
  return (
    <p className="mt-6 flex flex-wrap gap-2">
      {links.map((l) => (
        <a key={l.name} href={`https://t.me/${l.name}`} target="_blank" rel="noopener" className="key">
          <Send className="size-4" aria-hidden="true" />
          {l.label}
        </a>
      ))}
    </p>
  );
}
