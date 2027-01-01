"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { THEME_KEY } from "@/lib/display-script";

type Theme = "light" | "system" | "dark";
const THEMES: { value: Theme; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "system", label: "Auto", Icon: Monitor },
  { value: "dark", label: "Dark", Icon: Moon },
];

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  addEventListener("pageshow", listener); // back from the radio, see lib/display-script.ts
  return () => {
    listeners.delete(listener);
    removeEventListener("pageshow", listener);
  };
};
const read = (): Theme => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
};

function choose(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* storage blocked: it applies until the page closes */
  }
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  listeners.forEach((l) => l());
}

export default function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const theme = useSyncExternalStore(subscribe, read, () => "system" as Theme);
  return (
    <div role="radiogroup" aria-label="Color theme" className={compact ? "flex" : "grid grid-cols-3 gap-1.5"}>
      {THEMES.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={theme === value}
          aria-label={compact ? label : undefined}
          title={compact ? `${label} theme` : undefined}
          onClick={() => choose(value)}
          className={compact ? `key-flat ${theme === value ? "text-ink!" : ""}` : `key px-2 ${theme === value ? "key-on" : ""}`}
        >
          <Icon className="size-4" aria-hidden="true" />
          {!compact && label}
        </button>
      ))}
    </div>
  );
}
