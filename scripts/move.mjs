/**
 * Moves the site to atlas-radio.com/tv, or back to its own address. Changes settings only: nothing is published
 * until you push. Usage: node scripts/move.mjs radio|own [folder]
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const [to, root = path.join(import.meta.dirname, "..")] = process.argv.slice(2);
if (to !== "radio" && to !== "own") throw new Error("Say where to: radio or own");

// In every pair, first the text for a site of its own, then the text for atlas-radio.com/tv.
const SWAPS = {
  "src/config/place.ts": [[' = "own";', ' = "radio";']],
  "wrangler.jsonc": [
    ['  "workers_dev": true,\n', '  "workers_dev": true,\n  "routes": [{ "pattern": "atlas-radio.com/tv*", "zone_name": "atlas-radio.com" }],\n'],
    ['    "run_worker_first": ["/api/*"]\n', '    "run_worker_first": ["/tv/api/*", "/api/*"],\n    "base_path": "/tv"\n'],
  ],
  "public/_headers": [
    [
      "# The site lives on workers.dev itself, so copies there cannot be kept out of search results.\n",
      "# Copies of the site on workers.dev, previews included, stay out of search results.\nhttps://:worker.mosesadera777.workers.dev/*\n  X-Robots-Tag: noindex\n",
    ],
  ],
};
/** Files in public/ that name addresses of the site. */
const PREFIXED = { "public/_headers": /^\/(tv\/)?/gm, "public/manifest.webmanifest": /(?<=")\/(tv\/)?/g };

const files = {};
for (const file of new Set([...Object.keys(SWAPS), ...Object.keys(PREFIXED)])) files[file] = await readFile(path.join(root, file), "utf8");
for (const [file, pairs] of Object.entries(SWAPS)) {
  for (const [own, radio] of pairs) {
    const [from, into] = to === "radio" ? [own, radio] : [radio, own];
    if (to === "radio" && files[file].includes(radio)) continue; // already there
    if (files[file].includes(from)) files[file] = files[file].replace(from, () => into);
    else if (!files[file].includes(into)) throw new Error(`${file} does not look as expected. Nothing was changed.`);
  }
}
for (const [file, start] of Object.entries(PREFIXED)) files[file] = files[file].replace(start, to === "radio" ? "/tv/" : "/");
// An installed Atlas TV holds the whole address, so that its switch to the radio stays inside the app.
files["public/manifest.webmanifest"] = files["public/manifest.webmanifest"].replace('"scope": "/tv/"', '"scope": "/"');
for (const [file, text] of Object.entries(files)) await writeFile(path.join(root, file), text);
console.log(to === "radio" ? "Ready for atlas-radio.com/tv. Now follow MERGING.md from step 2." : "Back at its own address. Build, test and push to publish it.");
