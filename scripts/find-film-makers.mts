/**
 * Finds the YouTube channels of studios and film owners in data/film-makers.json: by the link on their own website, and by
 * the handle in the list, to compare. Runs on GitHub (workflow "Films"): node scripts/find-film-makers.mts OUTPUT [trailers|films|series]
 */
import { readFile, writeFile } from "node:fs/promises";
import { plain, youtubeOn } from "../src/lib/proof.ts";
import type { About } from "../src/lib/library-types.ts";
import { ask } from "./ask-worker.mts";

const lists = JSON.parse(await readFile(new URL("../data/film-makers.json", import.meta.url), "utf8")) as Record<string, [string, string, string][]>;
/** Without a name, all of them. */
const only = process.argv[3];
const all = Object.entries(lists).filter(([use]) => !only || use === only).flatMap(([use, list]) => list.map(([name, site, handle]) => ({ use, name, site, handle, links: [] as string[] })));
await Promise.all(
  all.map(async (m) => {
    if (!m.site) return;
    const res = await fetch(m.site, { headers: { "User-Agent": "Mozilla/5.0 (compatible; tv-stream-check/1.0)", Accept: "text/html" }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (!res?.ok) return void m.links.push(`(${res?.status ?? "no answer"})`);
    m.links = youtubeOn(plain((await res.text()).slice(0, 2_000_000))).slice(0, 3).map((l) => l.replace(/^c\//, "@"));
  })
);
const names = [...new Set(all.flatMap((m) => [m.handle, ...m.links.slice(0, 1).filter((l) => /^(UC[\w-]{22}|@[\w.%-]{3,60}|user\/[\w.%-]{2,60})$/.test(l))]))];
const known = new Map<string, About>();
for (let i = 0; i < names.length; i += 20) for (const a of await ask<About[]>("library/channels", names.slice(i, i + 20))) known.set(a.asked, a);
const result = all.map((m) => ({ ...m, byHandle: known.get(m.handle), byLink: known.get(m.links[0]) }));
await writeFile(process.argv[2], JSON.stringify(result, null, 1) + "\n");
console.log(`${all.length} makers, ${known.size} channels, ${result.filter((r) => r.byLink && r.byLink.channel === r.byHandle?.channel).length} confirmed by their website`);
