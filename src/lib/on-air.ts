/** How many YouTube channels one call may ask about: up to three requests each, and a free Worker has 50. */
export const PER_CALL = 15;

/** A YouTube channel that is on the air, as worker/on-air.ts answers. */
export interface OnAir {
  /** What was asked for: "UC…", "@handle" or "user/name". */
  asked: string;
  channel: string;
  title: string;
  video: string;
  name: string;
  /** On the air for so long already. Below ten only when asked for with "?any=1". */
  hours: number;
  /** Not on the air just now, but on most days: when its newest broadcast ended. Then `video` is the recording. */
  last?: string;
  allowed?: string[];
  blocked?: string[];
}

/** What a station that broadcasts for some hours a day shows, as worker/live-now.ts answers: the programme on now, or its newest recording. */
export interface LiveNow {
  video: string | null;
  live: boolean;
  /** When the recording was on. */
  ended?: string;
}
