/** How many YouTube channels one call may ask about: up to three requests each, and a free Worker has 50. */
export const PER_CALL = 15;

/** A YouTube channel that is on the air around the clock, as worker/on-air.ts answers. */
export interface OnAir {
  /** What was asked for: "UC…", "@handle" or "user/name". */
  asked: string;
  channel: string;
  title: string;
  video: string;
  name: string;
  allowed?: string[];
  blocked?: string[];
}
