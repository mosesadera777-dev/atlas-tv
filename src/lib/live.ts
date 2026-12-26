import { withBase } from "../config/site.ts";
import { byInterest, type Video } from "./feed.ts";

/** The Worker answers for a share of the channels at a time. See worker/videos.ts. */
export const PARTS = 2;
export const MATCHES = Array.from({ length: PARTS }, (_, i) => `/api/matches/${i + 1}`);

export interface Answer {
  /** Whether YouTube told us what is live, what is planned and what is open in the visitor's country. */
  checked: boolean;
  videos: Video[];
}

/** Null when nothing usable came back. If one part fails, the other still counts. */
export async function load(sources: string[], signal?: AbortSignal): Promise<Answer | null> {
  const parts = await Promise.all(
    sources.map(async (source): Promise<Answer | null> => {
      try {
        const res = await fetch(withBase(source), { signal });
        const data = res.ok ? ((await res.json()) as Answer) : null;
        return data && Array.isArray(data.videos) ? data : null;
      } catch {
        return null; // offline, or the page runs without the Worker
      }
    })
  );
  const good = parts.filter((p) => p !== null);
  if (good.length === 0) return null;
  const answer = { checked: good.every((p) => p.checked), videos: good.flatMap((p) => p.videos).sort(byInterest) };
  return answer.checked || answer.videos.length > 0 ? answer : null;
}
