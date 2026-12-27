/**
 * Twitch lets every site show its live streams, free of charge, in its own player and with the site named as "parent".
 * Nothing may lie over the player, and the page needs content of its own: https://dev.twitch.tv/docs/embed/
 */
interface TwitchPlayer {
  addEventListener(event: string, listener: () => void): void;
}
interface TwitchScript {
  Player: (new (box: HTMLElement, options: { channel: string; parent: string[]; width: string; height: string; autoplay: boolean }) => TwitchPlayer) & { PLAYING: string; OFFLINE: string; ENDED: string };
}
declare global {
  interface Window {
    Twitch?: TwitchScript;
  }
}
export const TWITCH_SCRIPT = "https://player.twitch.tv/js/embed/v1.js";
let script: Promise<TwitchScript> | null = null;

const load = (): Promise<TwitchScript> =>
  (script ??= new Promise<TwitchScript>((done, fail) => {
    const tag = document.createElement("script");
    tag.src = TWITCH_SCRIPT;
    tag.onload = () => (window.Twitch ? done(window.Twitch) : fail(new Error("Twitch")));
    tag.onerror = () => fail(new Error("Twitch"));
    document.head.append(tag);
  }).catch((error) => {
    script = null; // ask again next time
    throw error;
  }));

/** Puts the player into a box and says whether the channel is on the air. */
export async function showTwitch(box: HTMLElement, channel: string, say: (what: "playing" | "error") => void): Promise<void> {
  const { Player } = await load();
  if (!box.isConnected) return;
  const player = new Player(box, { channel, parent: [window.location.hostname], width: "100%", height: "100%", autoplay: true });
  player.addEventListener(Player.PLAYING, () => say("playing"));
  for (const event of [Player.OFFLINE, Player.ENDED]) player.addEventListener(event, () => say("error"));
}
