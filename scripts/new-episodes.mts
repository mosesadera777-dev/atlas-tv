/**
 * Makes the guide to new episodes from TVmaze (https://www.tvmaze.com/api, CC BY-SA, no key): the last five days and the
 * next seven. Runs every day on GitHub (workflow "New episodes"): node scripts/new-episodes.mts OUTPUT
 */
import { writeFile } from "node:fs/promises";
import type { NewEpisode } from "../src/lib/new-episodes.ts";
import { SERVICES } from "../src/lib/streaming.ts";

interface Place { name: string; country: { code: string } | null }
interface Show { id: number; name: string; type: string; language: string | null; genres: string[]; weight: number; premiered?: string | null; rating?: { average: number | null }; officialSite: string | null; image: { medium: string } | null; network: Place | null; webChannel: Place | null }
interface Entry { season: number | null; number: number | null; airdate: string; show?: Show; _embedded?: { show: Show } }

/** Countries whose television TVmaze covers well. Streaming services are asked for all at once. */
const COUNTRIES = ["US", "GB", "CA", "AU", "DE", "FR", "ES", "IT", "KR", "JP"];
const DAY = 86_400_000;
const days = Array.from({ length: 13 }, (_, i) => new Date(Date.now() + (i - 5) * DAY).toISOString().slice(0, 10));
const PER_DAY = 40;
/** Always listed, for the page "Streaming". */
const BIG = new Set<string>(SERVICES.flatMap((s) => s.maze));

let failed = 0;
async function get(path: string): Promise<Entry[]> {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(`https://api.tvmaze.com/${path}`, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (res?.ok) return (await res.json()) as Entry[];
    await new Promise((done) => setTimeout(done, 3_000 * attempt));
  }
  failed++;
  return [];
}
const paths = days.flatMap((day) => [`schedule/web?date=${day}`, ...COUNTRIES.map((c) => `schedule?country=${c}&date=${day}`)]);
const entries: Entry[] = [];
// They allow twenty requests in ten seconds.
for (let i = 0; i < paths.length; i += 8) {
  const [answers] = await Promise.all([Promise.all(paths.slice(i, i + 8).map(get)), new Promise((done) => setTimeout(done, 4_200))]);
  entries.push(...answers.flat());
}
if (failed > paths.length / 10) throw new Error(`${failed} of ${paths.length} requests failed`);

const groups = new Map<string, NewEpisode>();
for (const e of entries) {
  const show = e.show ?? e._embedded?.show;
  const at = show?.webChannel ?? show?.network;
  if (!show || !at || !["Scripted", "Animation", "Documentary"].includes(show.type) || show.genres.includes("Adult") || !days.includes(e.airdate)) continue;
  const key = `${show.id} ${e.airdate}`;
  const old = groups.get(key);
  if (old) {
    if (e.number && old.season === e.season) {
      old.first = Math.min(old.first ?? e.number, e.number);
      old.last = Math.max(old.last ?? e.number, e.number);
    }
    continue;
  }
  groups.set(key, {
    id: show.id, show: show.name, on: at.name, ...(at.country && { country: at.country.code }), day: e.airdate, ...(e.season && { season: e.season }), ...(e.number && { first: e.number, last: e.number }),
    ...(show.language && { language: show.language }), genres: show.genres.slice(0, 2), ...(show.image && { image: show.image.medium.replace("https://static.tvmaze.com/uploads/images/", "") }), weight: show.weight,
    ...(show.premiered && { since: show.premiered }), ...(show.rating?.average && { rating: show.rating.average }),
    ...(show.officialSite?.startsWith("https://") && { site: show.officialSite }),
  });
}
const all = [...groups.values()];
const episodes = days.flatMap((day) => all.filter((e) => e.day === day).sort((a, b) => b.weight - a.weight || a.show.localeCompare(b.show)).filter((e, i) => i < PER_DAY || BIG.has(e.on)));
console.log(`${episodes.length} of ${all.length} shows with new episodes on ${days.length} days, ${failed} requests failed`);
await writeFile(process.argv[2], JSON.stringify({ syncedAt: new Date().toISOString(), episodes }) + "\n");
