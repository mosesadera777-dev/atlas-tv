/** Address of the first quality in an HLS master playlist, or null when it is already a plain playlist. */
export function firstVariant(text: string, base: string): string | null {
  const lines = text.split(/\r?\n/);
  const at = lines.findIndex((l) => l.startsWith("#EXT-X-STREAM-INF"));
  const next = at < 0 ? undefined : lines.slice(at + 1).find((l) => l.trim() && !l.startsWith("#"));
  return next ? new URL(next.trim(), base).href : null;
}
