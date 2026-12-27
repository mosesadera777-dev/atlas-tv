/**
 * Listens to each station of src/content/match-radio.ts for a few seconds: is there sound, and what does the stream call
 * itself? Runs on GitHub (workflow "Match radio"): node scripts/check-radio.mts OUTPUT [MORE ADDRESSES TO TRY…]
 */
import { writeFile } from "node:fs/promises";
import { MATCH_RADIO } from "../src/content/match-radio.ts";

const [output, ...more] = process.argv.slice(2);
const ENOUGH = 40_000;

async function listen(url: string) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": "tv-stream-check/1.0", "Icy-MetaData": "1" }, signal: AbortSignal.timeout(20_000) });
    const kind = res.headers.get("content-type") ?? "";
    const about = { status: res.status, kind, calls: res.headers.get("icy-name") ?? "", at: new URL(res.url).host };
    if (!res.ok || !res.body) return { ...about, bytes: 0 };
    if (/mpegurl/i.test(kind) || /\.m3u8/.test(url)) {
      const next = (await res.text()).split("\n").find((l) => l.trim() && !l.startsWith("#"));
      const deeper: { bytes: number } = next ? await listen(new URL(next.trim(), res.url).href) : { bytes: 0 };
      return { ...about, bytes: deeper.bytes };
    }
    let bytes = 0;
    const reader = res.body.getReader();
    for (let piece = await reader.read(); !piece.done && (bytes += piece.value.length) <= ENOUGH; ) piece = await reader.read();
    await reader.cancel();
    return { ...about, bytes };
  } catch (error) {
    return { status: 0, kind: "", calls: String(error), at: "", bytes: 0 };
  }
}

const all = [...MATCH_RADIO.flatMap((r) => (r.stream ? [{ name: r.name, url: r.stream }] : [])), ...more.map((url) => ({ name: "try", url }))];
const heard = await Promise.all(all.map(async (r) => ({ ...r, ...(await listen(r.url)) })));
await writeFile(output, JSON.stringify(heard, null, 1));
for (const h of heard) console.log(h.bytes > ENOUGH / 4 ? "plays" : "SILENT", h.name, h.status, h.kind, h.bytes, h.calls);
