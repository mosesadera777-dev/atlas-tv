/** The part of YouTube's player interface that we use. https://developers.google.com/youtube/iframe_api_reference */
interface YouTube {
  Player: new (frame: HTMLIFrameElement, options: { events: { onError: (event: { data: number }) => void; onStateChange?: (event: { data: number }) => void } }) => unknown;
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

export function watchForErrors(frame: HTMLIFrameElement, onError: (code: number) => void, onEnd?: () => void): () => void {
  let gone = false;
  youtube().then(
    (yt) => gone || new yt.Player(frame, { events: { onError: ({ data }) => !gone && onError(data), onStateChange: ({ data }) => !gone && data === 0 && onEnd?.() } }),
    () => {}
  );
  return () => {
    gone = true;
  };
}

/**
 * The standard player, not youtube-nocookie.com: that one cannot see that somebody is signed in to YouTube,
 * so on connections that YouTube doubts it asks them to sign in again and again.
 */
/** `start` is in seconds. */
const options = (origin: string) => ({ autoplay: "1", playsinline: "1", rel: "0", enablejsapi: "1", origin });
export const embedUrl = (id: string, origin: string, start = 0) =>
  `https://www.youtube.com/embed/${id}?${new URLSearchParams({ ...options(origin), ...(start > 0 && { start: String(Math.floor(start)) }) })}`;
/** Whatever a channel is broadcasting at the moment. */
export const liveUrl = (channel: string, origin: string) => `https://www.youtube.com/embed/live_stream?${new URLSearchParams({ channel, ...options(origin) })}`;
