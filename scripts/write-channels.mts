import { writeFile } from "node:fs/promises";
import type { Channel } from "../src/lib/channel-rules.ts";

/** Writes the list of channels, and for the Worker which YouTube channels it may look up, each with the broadcast that belongs to the station. */
export async function writeChannels(list: { syncedAt: string; watchedAt?: string; channels: Channel[] }): Promise<void> {
  const into = (file: string) => new URL(`../src/data/${file}`, import.meta.url);
  const tubes: Record<string, string> = {};
  for (const c of list.channels) if (c.tube) tubes[c.tube] = c.video ?? tubes[c.tube] ?? "";
  await writeFile(into("channels.json"), JSON.stringify(list, null, 1) + "\n");
  await writeFile(into("tubes.json"), JSON.stringify(tubes, null, 1) + "\n");
}
