import { create } from "zustand";
import type { Channel } from "@/lib/channel-rules";

export type Item =
  | { kind: "channel"; id: string; name: string; country: string; url: string; site: string }
  | { kind: "video"; id: string; name: string; league: string };

export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "error";

interface PlayerState {
  current: Item | null;
  status: PlayerStatus;
  /** "stage" fills the page, "dock" sits in the corner while people browse. */
  size: "stage" | "dock";
  /** Goes up with every request to play, so that the same channel can be tried again. */
  turn: number;
  /** Videos that YouTube refused to play here, left out of the lists until the page is loaded again. */
  refused: string[];
}

export const usePlayer = create<PlayerState>()(() => ({ current: null, status: "idle", size: "stage", turn: 0, refused: [] }));

export const play = (item: Item, size: "stage" | "dock" = "stage") =>
  usePlayer.setState((s) => ({ current: item, size, status: item.kind === "video" ? "playing" : "loading", turn: s.turn + 1 }));
export const playChannel = (c: Channel, size?: "stage" | "dock") =>
  play({ kind: "channel", id: c.id, name: c.name, country: c.country, url: c.url, site: c.site }, size);
export const cannotPlay = (id: string) =>
  usePlayer.setState((s) => ({ refused: [...s.refused, id], ...(s.current?.kind === "video" && s.current.id === id && { status: "error" as const }) }));
export const stop = () => usePlayer.setState({ current: null, status: "idle" });
export const setSize = (size: "stage" | "dock") => usePlayer.setState({ size });
