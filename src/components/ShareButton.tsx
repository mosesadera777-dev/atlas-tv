"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { absoluteUrl } from "@/config/site";

export default function ShareButton({ id, name }: { id: string; name: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = absoluteUrl(`/channel?id=${encodeURIComponent(id)}`);
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) return await navigator.share({ title: name, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* closed again, or not allowed */
    }
  }
  const label = copied ? "Link copied" : `Share ${name}`;
  return (
    <button type="button" className="key-flat" onClick={() => void share()} aria-label={label} title={label}>
      {copied ? <Check className="size-5" aria-hidden="true" /> : <Share2 className="size-[1.15rem]" aria-hidden="true" />}
    </button>
  );
}
