/** Reads the open iptv-org directory. */
import { readFile } from "node:fs/promises";
import { COUNTRIES } from "../src/data/countries.ts";
import { parseCsv, readEntries, type Entry, type Row } from "../src/lib/channel-rules.ts";

/** Null when there is no such file. The server turns some requests away when many come at once, so it is asked again. */
const get = async (path: string): Promise<string | null> => {
  for (let wait = 2_000; ; wait *= 2) {
    const res = await fetch(`https://raw.githubusercontent.com/iptv-org/${path}`, { signal: AbortSignal.timeout(60_000) }).catch(() => null);
    if (res?.ok) return res.text();
    if (res?.status === 404) return null;
    if (wait > 20_000) throw new Error(`${path}: ${res?.status ?? "no answer"}`);
    await new Promise((done) => setTimeout(done, wait));
  }
};

export async function readDirectory() {
  const table = async (name: string) => {
    const text = await get(`database/master/data/${name}.csv`);
    if (!text) throw new Error("The directory has moved");
    return parseCsv(text);
  };
  const [channels, blocklist, feeds] = await Promise.all([table("channels"), table("blocklist"), table("feeds")]);
  const rows = new Map(channels.map((r) => [r.id, r as unknown as Row]));
  /** With our own exceptions: channels whose owners asked, or that turned out wrong. */
  const blocked = new Set<string>([...blocklist.map((r) => r.channel), ...(JSON.parse(await readFile(new URL("../src/content/left-out.json", import.meta.url), "utf8")) as string[])]);
  const languages = new Map<string, string[]>();
  for (const f of feeds) if (f.languages && (f.is_main === "TRUE" || !languages.has(f.channel))) languages.set(f.channel, f.languages.split(";").slice(0, 3));

  const known = new Set(COUNTRIES.map((c) => c.code));
  const files = COUNTRIES.map((c) => (c.code === "GB" ? "uk" : c.code.toLowerCase()));
  const read: Entry[][] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (next < files.length) {
        const at = next++;
        const text = await get(`iptv/master/streams/${files[at]}.m3u`);
        read[at] = text ? readEntries(text, rows, blocked).filter((e) => known.has(e.country)) : [];
      }
    })
  );
  return { rows, blocked, languages, known, entries: read.flat() };
}
