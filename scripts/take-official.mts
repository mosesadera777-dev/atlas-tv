/**
 * Takes over what the broadcasters' websites said (branch "official", workflow "Official") into data/official.json.
 * "playing" as an argument takes what their players asked for (workflow "Official in a browser").
 */
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { tidy } from "../src/lib/proof.ts";

const branch = process.argv[2] ?? "official";
const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28 });
interface Part {
  sites: number;
  answered: number;
  proven: Record<string, string[]>;
  seen: Record<string, string[]>;
  youtube: Record<string, string[]>;
  /** When each YouTube channel was last asked whether it is on the air. */
  asked?: Record<string, string>;
  missed?: Record<string, string>;
  /** Channels whose own stream answers but shows no picture. */
  silent?: Record<string, string>;
  /** Channels whose website shows them on Twitch. */
  twitch?: Record<string, string>;
}
const files = git("ls-tree", "--name-only", `origin/${branch}`).trim().split("\n").filter((f) => /^part-\d+\.json$/.test(f));
const parts = files.map((f) => JSON.parse(git("show", `origin/${branch}:${f}`)) as Part);
const target = new URL("../data/official.json", import.meta.url);
/** A website that does not answer this time has not taken anything back, so earlier answers stay. */
const last = JSON.parse(await readFile(target, "utf8")) as Part;
function join(key: "proven" | "seen" | "youtube") {
  const neat = (said: string) => (key === "youtube" ? said : tidy(said));
  const all = new Map(Object.entries(last[key]));
  for (const p of parts) for (const [id, said] of Object.entries(p[key])) all.set(id, [...new Set([...said, ...(all.get(id) ?? [])].map(neat))].slice(0, 8));
  return Object.fromEntries([...all].sort(([a], [b]) => (a < b ? -1 : 1)));
}
/** A stream on the websites of several broadcasters is an advertisement or a sample, or belongs to somebody else. */
const users = Map.groupBy(parts.flatMap((p) => Object.entries(p.seen).flatMap(([id, urls]) => urls.map((url) => ({ url, id })))), (s) => s.url);
const shared = new Set([...users].filter(([, s]) => s.length > 2).map(([url]) => url));
for (const p of parts) for (const [id, urls] of Object.entries(p.seen)) p.seen[id] = urls.filter((u) => !shared.has(u));
if (shared.size > 0) console.log(`On more than two websites, left out: ${[...shared].join(" ")}`);
const official = { proven: join("proven"), seen: join("seen"), youtube: join("youtube"), twitch: Object.assign({}, last.twitch, ...parts.map((p) => p.twitch)) as Record<string, string>, asked: last.asked ?? {}, missed: last.missed ?? {}, silent: last.silent ?? {} };
await writeFile(target, JSON.stringify(official, null, 1) + "\n");
const sum = (key: "sites" | "answered") => parts.reduce((n, p) => n + p[key], 0);
console.log(`${files.length} parts, ${sum("answered")} of ${sum("sites")} websites answered. Proven: ${Object.keys(official.proven).length}, new streams: ${Object.keys(official.seen).length}, YouTube: ${Object.keys(official.youtube).length}, Twitch: ${Object.keys(official.twitch).length}`);
