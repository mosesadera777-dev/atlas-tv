import { create } from "zustand";
import type { MatchRadio } from "@/content/match-radio";
import type { Station } from "@/content/stations";
import { allChannels } from "@/lib/all-channels";
import type { Channel } from "@/lib/channel-rules";
import { plays } from "@/lib/main-stations";
import { reception } from "@/lib/use-stations";
import { useLibrary } from "./library";

export type Item =
  | { kind: "channel"; id: string; name: string; country: string; url: string; site: string; native?: true; video?: string; tube?: string; twitch?: string; /** Sound only. */ radio?: true }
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
  /** The station's own stream does not play here, so its YouTube channel does instead. */
  spare: boolean;
  /** Not live: a station's newest broadcasts or programs, and of what day the first one is. */
  recorded: { what: "broadcasts" | "programs"; at: string } | null;
}

export const usePlayer = create<PlayerState>()(() => ({ current: null, status: "idle", size: "stage", turn: 0, refused: [], list: null, queue: null, doubt: false, spare: false, recorded: null }));

type Episode = Extract<Item, { kind: "video" }>;

export const play = (item: Item, size: "stage" | "dock" = "stage") =>
  usePlayer.setState((s) => ({ current: item, size, status: item.kind === "channel" ? "loading" : "playing", turn: s.turn + 1, doubt: false, queue: null, spare: false, recorded: null }));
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
  play({ kind: "channel", id: c.id, name: c.name, country: c.country, url: c.url, site: c.site, native: c.native, video: c.video, tube: c.tube, twitch: c.twitch }, size);
  const { own, dark } = reception();
  usePlayer.setState({ list, spare: c.programs === true && c.url !== "" && (dark.has(c.id) || (c.home === true && own !== "" && own !== c.country)) });
  useLibrary.getState().watched(c.id);
}
/**
 * The channel before or after the current one: in the list it was chosen from, or else among all, which stand by country.
 * Those that show nothing here these days are passed over.
 */
export async function neighbor(by: 1 | -1): Promise<Channel | null> {
  const { current, list } = usePlayer.getState();
  if (current?.kind !== "channel" || current.radio) return null;
  const from = list?.some((c) => c.id !== current.id) ? list : await allChannels().catch(() => []);
  const { own, dark } = reception();
  const good = from.filter((c) => c.id === current.id || plays(c, own, dark));
  const ring = good.some((c) => c.id !== current.id) ? good : from;
  const at = ring.findIndex((c) => c.id === current.id);
  const next = ring[at < 0 ? 0 : (at + by + ring.length) % ring.length];
  return next && next.id !== current.id ? next : null;
}
/** On to the next channel, like the buttons of a remote control. */
export async function step(by: 1 | -1) {
  const { current, size, list, queue } = usePlayer.getState();
  if (queue) {
    const { at } = placeOf({ current, queue });
    if (at >= 0 && queue[at + by]) playEpisode(queue, at + by, size);
    return;
  }
  const next = await neighbor(by);
  if (next && usePlayer.getState().current?.id === current?.id) playChannel(next, size, list);
}
/** The stream of a station failed. One with a YouTube channel of its own goes on there. */
export const failed = () => usePlayer.setState((s) => (s.current?.kind === "channel" && s.current.url && s.current.tube && !s.spare ? { spare: true, status: "loading" } : { status: "error" }));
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
