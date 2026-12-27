import { create } from "zustand";
import type { MatchRadio } from "@/content/match-radio";
import type { Station } from "@/content/stations";
import { allChannels } from "@/lib/all-channels";
import type { Channel } from "@/lib/channel-rules";
import { useLibrary } from "./library";

export type Item =
  | { kind: "channel"; id: string; name: string; country: string; url: string; site: string; native?: true; video?: string; tube?: string; twitch?: string; part?: true; /** Sound only. */ radio?: true }
  /** `from` is who posted it, where that is no league of ours. */
  | { kind: "video"; id: string; name: string; league: string; from?: string }
  /** A cinema room, which shows what the clock says. */
  | { kind: "room"; id: string; name: string };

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
  /** The channels that the current one was chosen from. Without a list, all of them. */
  list: Channel[] | null;
  /** The episodes that the current one belongs to. */
  queue: Episode[] | null;
  /** YouTube will not play the current video, and only its own message says why. */
  doubt: boolean;
  /** A station that is not on the air at the moment shows its newest broadcast: when that ended. */
  recorded: string | null;
}

export const usePlayer = create<PlayerState>()(() => ({ current: null, status: "idle", size: "stage", turn: 0, refused: [], list: null, queue: null, doubt: false, recorded: null }));

type Episode = Extract<Item, { kind: "video" }>;

export const play = (item: Item, size: "stage" | "dock" = "stage") =>
  usePlayer.setState((s) => ({ current: item, size, status: item.kind === "channel" && (!item.video || item.part) ? "loading" : "playing", turn: s.turn + 1, doubt: false, queue: null, recorded: null }));
export function playEpisode(queue: Episode[], at: number, size?: "stage" | "dock") {
  play(queue[at], size);
  usePlayer.setState({ queue });
}
/** The place of the current episode, and how many there are. */
export const placeOf = (s: Pick<PlayerState, "current" | "queue">) => ({ at: s.queue?.findIndex((e) => e.id === s.current?.id) ?? -1, of: s.queue?.length ?? 0 });
/** An episode is over: on with the next one. */
export function ended(id: string) {
  if (usePlayer.getState().current?.id === id) void step(1);
}
export const doubt = (id: string) => usePlayer.setState((s) => (s.current?.id === id ? { doubt: true } : {}));
export function playChannel(c: Channel, size?: "stage" | "dock", list: Channel[] | null = null) {
  play({ kind: "channel", id: c.id, name: c.name, country: c.country, url: c.url, site: c.site, native: c.native, video: c.video, tube: c.tube, twitch: c.twitch, part: c.part }, size);
  usePlayer.setState({ list });
  useLibrary.getState().watched(c.id);
}
/** On to the next channel, like the buttons of a remote control. */
export async function step(by: 1 | -1) {
  const { current, size, list, queue } = usePlayer.getState();
  if (queue) {
    const { at } = placeOf({ current, queue });
    if (at >= 0 && queue[at + by]) playEpisode(queue, at + by, size);
    return;
  }
  if (current?.kind !== "channel" || current.radio) return;
  const from = list && list.length > 1 ? list : await allChannels().catch(() => []);
  if (from.length === 0 || usePlayer.getState().current?.id !== current.id) return;
  const at = from.findIndex((c) => c.id === current.id);
  const next = from[at < 0 ? 0 : (at + by + from.length) % from.length];
  if (next.id !== current.id) playChannel(next, size, list);
}
export const playStation = ({ id, name, country, site, url }: Station) => {
  play({ kind: "channel", id, name, country, url, site });
  usePlayer.setState({ list: null });
};
/** Starts small, so that the scores stay in sight. */
export const playRadio = ({ id, name, country, site, stream }: MatchRadio) => {
  play({ kind: "channel", id, name, country, url: stream!, site, radio: true }, "dock");
  usePlayer.setState({ list: null });
};
export const cannotPlay = (id: string) =>
  usePlayer.setState((s) => ({ refused: [...s.refused, id], ...(s.current?.kind === "video" && s.current.id === id && { status: "error" as const }) }));
export const stop = () => usePlayer.setState({ current: null, status: "idle" });
export const setSize = (size: "stage" | "dock") => usePlayer.setState({ size });
