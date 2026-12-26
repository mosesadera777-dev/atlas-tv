import { load, type Answer } from "./live";

/** Calls back now, every three minutes while the page is visible, and when somebody comes back to it. */
export function keepLoading(sources: string[], onAnswer: (answer: Answer | null) => void): () => void {
  const control = new AbortController();
  let last = 0;
  const go = async () => {
    last = Date.now();
    const answer = await load(sources, control.signal);
    if (!control.signal.aborted) onAnswer(answer);
  };
  const look = () => document.visibilityState === "visible" && Date.now() - last > 120_000 && void go();
  void go();
  const timer = setInterval(look, 60_000);
  document.addEventListener("visibilitychange", look);
  return () => {
    control.abort();
    clearInterval(timer);
    document.removeEventListener("visibilitychange", look);
  };
}
