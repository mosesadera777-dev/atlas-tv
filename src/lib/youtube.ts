/** The part of YouTube's player interface that we use. https://developers.google.com/youtube/iframe_api_reference */
interface YouTube {
  Player: new (frame: HTMLIFrameElement, options: { events: { onError: (event: { data: number }) => void; onStateChange?: (event: { data: number }) => void } }) => { nextVideo: () => void };
}
declare global {
  interface Window {
    YT?: Partial<YouTube>;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let loading: Promise<YouTube> | undefined;

/** Loads YouTube's script when the first video is played, not before. The video also plays without it. */
function youtube(): Promise<YouTube> {
  return (loading ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YouTube);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      loading = undefined;
      reject(new Error("YouTube's script did not load"));
    };
    document.head.append(script);
  }));
}

/** Deleted or private. */
export const isGone = (code: number) => code === 100;
/**
 * Not allowed on other sites or in this country, but YouTube also says this when it wants the visitor to sign in
 * to show that they are no bot. So its own message, with the button to do that, has to stay visible.
 */
export const isRefused = (code: number) => code === 101 || code === 150;

/** How many videos of a list may fail before YouTube's message stays. It fails for every one of them if it wants the visitor to sign in. */
const SKIPS = 3;

/** With `inList`, more videos follow the first one. Then one that does not play is passed over, and only the last is the end. */
export function watchForErrors(frame: HTMLIFrameElement, onError: (code: number) => void, onEnd?: () => void, inList = false): () => void {
  let gone = false;
  let skips = 0;
  let over: ReturnType<typeof setTimeout> | undefined;
  youtube().then(
    (yt) => {
      if (gone) return;
      const player = new yt.Player(frame, {
        events: {
          onError: ({ data }) => {
            if (gone) return;
            if (inList && skips++ < SKIPS && (isGone(data) || isRefused(data))) player.nextVideo();
            else onError(data);
          },
          onStateChange: ({ data }) => {
            clearTimeout(over);
            if (gone) return;
            if (data === 1) skips = 0;
            if (data === 0) over = setTimeout(() => !gone && onEnd?.(), inList ? 5_000 : 0); // the next one of a list begins within that time
          },
        },
      });
    },
    () => {}
  );
  return () => {
    gone = true;
    clearTimeout(over);
  };
}

/**
 * The standard player, not youtube-nocookie.com: that one cannot see that somebody is signed in to YouTube,
 * so on connections that YouTube doubts it asks them to sign in again and again.
 */
const options = (origin: string) => ({ autoplay: "1", playsinline: "1", rel: "0", enablejsapi: "1", origin });
/** `start` is in seconds. `more` are videos that follow by themselves. */
export const embedUrl = (id: string, origin: string, start = 0, more: string[] = []) =>
  `https://www.youtube.com/embed/${id}?${new URLSearchParams({ ...options(origin), ...(start > 0 && { start: String(Math.floor(start)) }), ...(more.length > 0 && { playlist: more.join() }) })}`;
/** Whatever a channel is broadcasting at the moment. */
export const liveUrl = (channel: string, origin: string) => `https://www.youtube.com/embed/live_stream?${new URLSearchParams({ channel, ...options(origin) })}`;
/** The newest programs of a channel, as YouTube lists them itself. */
export const programsUrl = (channel: string, origin: string) => `https://www.youtube.com/embed/videoseries?${new URLSearchParams({ list: `UULF${channel.slice(2)}`, ...options(origin) })}`;
