import { usePlayer } from "@/store/player";

/** A slow wave for the globe while something is on. Browsers cannot measure the sound of most streams. */
export const BANDS = 24;
const bands = new Float32Array(BANDS);
let last = 0;

export function sampleLevels(now: number): { bands: Float32Array } {
  const dt = Math.min(100, Math.max(0, now - last));
  last = now;
  const playing = usePlayer.getState().status === "playing";
  for (let i = 0; i < BANDS; i++) {
    const target = playing ? 0.26 + 0.12 * Math.sin(now / 900 + i * 0.7) + 0.07 * Math.sin(now / 370 + i * 1.9) : 0;
    bands[i] += (target - bands[i]) * (1 - Math.exp(-dt * 0.008));
  }
  return { bands };
}
