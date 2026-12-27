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
  /** On the air for so long already. Below ten only when asked for with "?any=1". */
  hours: number;
  allowed?: string[];
  blocked?: string[];
}
