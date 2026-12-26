import { withBase } from "../../config/site.ts";
import { readLeague, update, type History, type League, type Season } from "./league.ts";

async function get<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(withBase(url));
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null; // offline, or the page runs without the Worker
  }
}
const files = new Map<string, Promise<History | null>>();
const leagues = new Map<string, Promise<League | null>>();
const once = <T,>(store: Map<string, Promise<T | null>>, slug: string, make: () => Promise<T | null>) => {
  let answer = store.get(slug);
  if (!answer) {
    answer = make().then((value) => {
      if (value === null) store.delete(slug); // may be asked again
      return value;
    });
    store.set(slug, answer);
  }
  return answer;
};

/** Past results, as they were when the site was built. */
export const loadHistory = (slug: string): Promise<History | null> => once(files, slug, () => get<History>(`/results/${slug}.json`));

/** The league with everything known today. */
export const loadLeague = (slug: string): Promise<League | null> =>
  once(leagues, slug, async () => {
    const [history, season] = await Promise.all([loadHistory(slug), get<Season>(`/api/season/${slug}`)]);
    return history && readLeague(season ? update(history, season) : history, new Date().toISOString().slice(0, 10));
  });
