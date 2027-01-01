/** Reads the open iptv-org directory, and some smaller lists after it. */
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COUNTRIES } from "../src/data/countries.ts";
import { MORE_LISTS, readMoreLists } from "./more-lists.mts";
import { parseCsv, readEntries, type Channel, type Row } from "../src/lib/channel-rules.ts";

/** Both halves of the directory as archives, two requests instead of 250, and the other lists. */
async function download(): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), "directory-"));
  await Promise.all(
    [{ repo: "iptv-org/database", branch: "master" }, { repo: "iptv-org/iptv", branch: "master" }, ...MORE_LISTS].map(async ({ repo, branch }) => {
      const name = repo.replace("/", "_");
      for (let wait = 2_000; ; wait *= 2) {
        const res = await fetch(`https://codeload.github.com/${repo}/tar.gz/refs/heads/${branch}`, { signal: AbortSignal.timeout(90_000) }).catch(() => null);
        if (res?.ok) {
          await writeFile(join(folder, `${name}.tgz`), Buffer.from(await res.arrayBuffer()));
          execFileSync("tar", ["-xzf", `${name}.tgz`], { cwd: folder });
          return;
        }
        if (wait > 40_000 && repo.startsWith("iptv-org/")) throw new Error(`${repo}: ${res?.status ?? "no answer"}`);
        if (wait > 40_000 || res?.status === 404) return void console.log(`${repo}: ${res?.status ?? "no answer"}`); // the others are a bonus
        await new Promise((done) => setTimeout(done, wait));
      }
    })
  );
  return folder;
}

export async function readDirectory(films = false) {
  const folder = await download();
  const get = (path: string) => readFile(join(folder, path), "utf8").catch(() => null);
  const table = async (name: string) => {
    const text = await get(`database-master/data/${name}.csv`);
    if (!text) throw new Error("The directory has moved");
    return parseCsv(text);
  };
  const [channels, blocklist, feeds] = await Promise.all([table("channels"), table("blocklist"), table("feeds")]);
  const rows = new Map(channels.map((r) => [r.id, r as unknown as Row]));
  /** Stations that the directory does not know, mostly of small islands. */
  const more = JSON.parse(await readFile(new URL("../src/content/more-stations.json", import.meta.url), "utf8")) as Omit<Row, "is_nsfw" | "closed">[];
  for (const r of more) if (!rows.has(r.id)) rows.set(r.id, { ...r, is_nsfw: "FALSE", closed: "" });
  /** With our own exceptions: channels whose owners asked, or that turned out wrong. */
  const blocked = new Set<string>([...blocklist.map((r) => r.channel), ...(JSON.parse(await readFile(new URL("../src/content/left-out.json", import.meta.url), "utf8")) as string[])]);
  const languages = new Map<string, string[]>();
  for (const f of feeds) if (f.languages && (f.is_main === "TRUE" || !languages.has(f.channel))) languages.set(f.channel, f.languages.split(";").slice(0, 3));

  const known = new Set(COUNTRIES.map((c) => c.code));
  const entries: Channel[] = [];
  for (const { code } of COUNTRIES) {
    const text = await get(`iptv-master/streams/${code === "GB" ? "uk" : code.toLowerCase()}.m3u`);
    // Many servers that the directory knows by an open address answer an encrypted one as well. The check finds out.
    if (text) entries.push(...readEntries(text.replace(/^http:\/\//gm, "https://"), rows, blocked, films).filter((e) => known.has(e.country)));
  }
  const there = new Set(entries.map((e) => `${e.id} ${e.url}`));
  if (!films) entries.push(...(await readMoreLists(folder, rows, blocked)).filter((e) => known.has(e.country) && !there.has(`${e.id} ${e.url}`)));
  return { rows, blocked, languages, known, entries };
}
