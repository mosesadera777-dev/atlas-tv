import { create } from "zustand";

const KEY = "atlas-tv-favorites";
interface Favorites {
  ids: string[];
  ready: boolean;
  load: () => void;
  toggle: (id: string) => void;
}
const read = (): string[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string").slice(0, 300) : [];
  } catch {
    return [];
  }
};
/** Channel IDs, kept in this browser only. */
export const useFavorites = create<Favorites>()((set, get) => ({
  ids: [],
  ready: false,
  load: () => !get().ready && set({ ids: read(), ready: true }),
  toggle: (id) => {
    const ids = get().ready ? get().ids : read();
    const next = ids.includes(id) ? ids.filter((i) => i !== id) : [id, ...ids];
    set({ ids: next, ready: true });
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage blocked: it still works until the page closes */
    }
  },
}));
