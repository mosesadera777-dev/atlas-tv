import { create } from "zustand";

const FAVORITES = "atlas-tv-favorites";
const RECENT = "atlas-tv-recent";
const KEEP = 24;

interface Library {
  favorites: string[];
  recent: string[];
  ready: boolean;
  load: () => void;
  toggle: (id: string) => void;
  watched: (id: string) => void;
  clearRecent: () => void;
}
const read = (key: string): string[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string").slice(0, 300) : [];
  } catch {
    return [];
  }
};
const write = (key: string, ids: string[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    /* storage blocked: it still works until the page closes */
  }
};

/** Channel IDs, kept in this browser only. */
export const useLibrary = create<Library>()((set, get) => ({
  favorites: [],
  recent: [],
  ready: false,
  // Returns nothing: effects call it, and React takes what an effect returns for a cleanup function.
  load: () => {
    if (!get().ready) set({ favorites: read(FAVORITES), recent: read(RECENT), ready: true });
  },
  toggle: (id) => {
    get().load();
    const favorites = get().favorites.includes(id) ? get().favorites.filter((i) => i !== id) : [id, ...get().favorites];
    set({ favorites });
    write(FAVORITES, favorites);
  },
  watched: (id) => {
    get().load();
    const recent = [id, ...get().recent.filter((i) => i !== id)].slice(0, KEEP);
    set({ recent });
    write(RECENT, recent);
  },
  clearRecent: () => {
    set({ recent: [] });
    write(RECENT, []);
  },
}));
