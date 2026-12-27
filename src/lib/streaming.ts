import type { TitleCard } from "./titles.ts";

/** The big services, by their ID at the Streaming Availability API, and what TVmaze calls them. */
export const SERVICES = [
  { id: "netflix", name: "Netflix", maze: ["Netflix"] },
  { id: "hbo", name: "HBO Max", maze: ["HBO Max", "HBO", "Max"] },
  { id: "prime", name: "Prime Video", maze: ["Prime Video"] },
  { id: "disney", name: "Disney+", maze: ["Disney+"] },
  { id: "apple", name: "Apple TV", maze: ["Apple TV", "Apple TV+"] },
  { id: "hulu", name: "Hulu", maze: ["Hulu"] },
  { id: "paramount", name: "Paramount+", maze: ["Paramount+"] },
  { id: "peacock", name: "Peacock", maze: ["Peacock"] },
] as const;
export type ServiceId = (typeof SERVICES)[number]["id"];
export const serviceName = (id: string) => SERVICES.find((s) => s.id === id)?.name ?? id;

/** Something that came, or comes, to a service. */
export interface Arrival {
  service: ServiceId;
  /** YYYY-MM-DD */
  date: string;
  title: TitleCard;
}
export interface Edition {
  /** "tvmaze" knows only series, by their new episodes, and is the same everywhere. */
  source: "streaming" | "tvmaze";
  /** The country that the lists are for, in capitals. Empty: for no country in particular. */
  country: string;
  at: string;
  services: { id: ServiceId; films: TitleCard[]; series: TitleCard[] }[];
  fresh: Arrival[];
  soon: Arrival[];
}
/** GET /api/free: what can be watched free, and legally, at other services in the visitor's country. */
export interface FreeList {
  /** "tmdb" knows more countries, but not which service it is. */
  source: "streaming" | "tmdb" | "none";
  country: string;
  at?: string;
  films: FreeTitle[];
  series: FreeTitle[];
}
export interface FreeTitle {
  title: TitleCard;
  /** Names of the services that show it free. */
  on: string[];
}
/** One way to watch, with the address at the service itself. */
export interface Offer {
  service: string;
  type: "free" | "subscription" | "rent" | "buy" | "addon";
  link: string;
  price?: string;
}
export const OFFER: Record<Offer["type"], string> = { free: "free", subscription: "with a subscription", rent: "to rent", buy: "to buy", addon: "as an extra" };
