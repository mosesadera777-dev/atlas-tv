import { create } from "zustand";
import type { Station } from "@/content/stations";
import type { Channel } from "@/lib/channel-rules";

export type Item =
  | { kind: "channel"; id: string; name: string; country: string; url: string; site: string }
  | { kind: "dailymotion"; id: string; name: string; country: string; video: string }
  | { kind: "video"; id: string; name: string; league: string };

export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "error";

interface PlayerState {
  current: Item | null;
  status: PlayerStatus;
  /** "stage" fills the page, "dock" sits in the corner while people browse. */
  size: "stage" | "dock";
  /** Goes up with every request to play, so that the same channel can be tried again. */
  turn: number;
  /** Videos that turned out to be gone, left out of the lists until the page is loaded again. */
  refused: string[];
  /** YouTube will not play the current video, and only its own message says why. */
  doubt: boolean;
}

export const usePlayer = create<PlayerState>()(() => ({ current: null, status: "idle", size: "stage", turn: 0, refused: [], doubt: false }));

export const play = (item: Item, size: "stage" | "dock" = "stage") =>
  usePlayer.setState((s) => ({ current: item, size, status: item.kind === "channel" ? "loading" : "playing", turn: s.turn + 1, doubt: false }));
export const doubt = (id: string) => usePlayer.setState((s) => (s.current?.id === id ? { doubt: true } : {}));
export const playChannel = (c: Channel, size?: "stage" | "dock") =>
  play({ kind: "channel", id: c.id, name: c.name, country: c.country, url: c.url, site: c.site }, size);
export const playStation = ({ id, name, country, site, url, dailymotion }: Station) =>
  play(url ? { kind: "channel", id, name, country, url, site } : { kind: "dailymotion", id, name, country, video: dailymotion! });
export const cannotPlay = (id: string) =>
  usePlayer.setState((s) => ({ refused: [...s.refused, id], ...(s.current?.kind === "video" && s.current.id === id && { status: "error" as const }) }));
export const stop = () => usePlayer.setState({ current: null, status: "idle" });
export const setSize = (size: "stage" | "dock") => usePlayer.setState({ size });
