/** What worker/library.ts answers. */
export interface About {
  asked: string;
  channel: string;
  name: string;
  handle?: string;
  country?: string;
  about: string;
  subscribers: number;
  videos: number;
}
export interface Listed {
  id: string;
  title: string;
  at: string;
  channel: string;
  seconds: number;
  views: number;
  language?: string;
  allowed?: string[];
  blocked?: string[];
}
