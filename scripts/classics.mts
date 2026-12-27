/** Checks the films of src/content/classics.ts at the Internet Archive, whose API is open: node scripts/classics.mts src/data/classics.json */
import { writeFile } from "node:fs/promises";
import { CLASSICS, type Classic } from "../src/content/classics.ts";
import { archiveId } from "../src/lib/archive.ts";
import type { Film } from "../src/lib/cinema.ts";

interface File { name: string; format: string; length?: string; source: string; original?: string }
interface Item { is_dark?: boolean; metadata?: Record<string, unknown>; files?: File[] }
const seconds = (s: string) => (s.includes(":") ? s.split(":").reduce((n, x) => n * 60 + Number(x), 0) : Number(s));

async function check(c: Classic): Promise<Film | string> {
  const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(c.id)}`, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(String(res.status));
  const item = (await res.json()) as Item;
  if (!item.metadata || item.is_dark) return "gone";
  if (item.metadata["access-restricted-item"] === "true") return "not for everybody";
  const videos = (item.files ?? []).filter((f) => f.length && /\.(mp4|m4v)$/i.test(f.name) && !f.name.includes("sample"));
  // Two films of different length in one upload: the player would show the wrong one, or a row of them.
  const lengths = videos.map((f) => Math.round(seconds(f.length!)));
  if (lengths.length === 0) return "no file that every browser plays";
  if (Math.max(...lengths) - Math.min(...lengths) > 20) return `several videos: ${videos.map((f) => `${f.name} ${f.length}`).join(", ")}`;
  if (lengths[0] < 240) return "too short";
  return { id: archiveId(c.id), title: `${c.title} (${c.year}) | ${c.who}`, by: "internet-archive", seconds: Math.min(...lengths), at: `${c.year}-01-01` };
}
const found = new Map<string, Film>();
const queue = [...CLASSICS];
let failed = 0;
await Promise.all(
  Array.from({ length: 5 }, async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      const film = await check(c).catch(() => check(c!)).catch((e) => (failed++, String(e)));
      if (typeof film === "string") console.log(`${c.title} (${c.id}): ${film}`);
      else found.set(c.id, film);
    }
  })
);
const films = CLASSICS.flatMap((c) => found.get(c.id) ?? []);
console.log(`${films.length} of ${CLASSICS.length} films, ${Math.round(films.reduce((n, f) => n + f.seconds, 0) / 3600)} hours`);
if (failed > 5) throw new Error("The Archive did not answer. The old list stays.");
await writeFile(process.argv[2], JSON.stringify({ syncedAt: new Date().toISOString().slice(0, 10), films }) + "\n");
