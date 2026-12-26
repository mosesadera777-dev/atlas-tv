/** Takes over what the broadcasters' websites said (branch "official", workflow "Official") into data/official.json. */
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";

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
}
const files = git("ls-tree", "--name-only", "origin/official").trim().split("\n").filter((f) => /^part-\d+\.json$/.test(f));
const parts = files.map((f) => JSON.parse(git("show", `origin/official:${f}`)) as Part);
const target = new URL("../data/official.json", import.meta.url);
/** A website that does not answer this time has not taken anything back, so earlier answers stay. */
const last = JSON.parse(await readFile(target, "utf8")) as Part;
const join = (key: "proven" | "seen" | "youtube") => Object.fromEntries([last, ...parts].flatMap((p) => Object.entries(p[key])).sort(([a], [b]) => (a < b ? -1 : 1)));
const official = { proven: join("proven"), seen: join("seen"), youtube: join("youtube"), asked: last.asked ?? {}, missed: last.missed ?? {} };
await writeFile(target, JSON.stringify(official, null, 1) + "\n");
const sum = (key: "sites" | "answered") => parts.reduce((n, p) => n + p[key], 0);
console.log(`${files.length} parts, ${sum("answered")} of ${sum("sites")} websites answered. Proven: ${Object.keys(official.proven).length}, new streams: ${Object.keys(official.seen).length}, YouTube: ${Object.keys(official.youtube).length}`);
