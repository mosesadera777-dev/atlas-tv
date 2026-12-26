import { withBase } from "@/config/site";
import type { Channel } from "./channel-rules";

let asked: Promise<Channel[]> | null = null;

/** The whole list, fetched once and only when something needs it. */
export const allChannels = (): Promise<Channel[]> =>
  (asked ??= fetch(withBase("/channels.json"))
    .then((res) => {
      if (!res.ok) throw new Error(String(res.status));
      return res.json() as Promise<Channel[]>;
    })
    .catch((error) => {
      asked = null; // ask again next time
      throw error;
    }));
