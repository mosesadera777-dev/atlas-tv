import type { Channel } from "./channel-rules.ts";

export interface Kind {
  slug: string;
  name: string;
  /** Categories of the directory that belong here. */
  covers: string[];
  lead: string;
}

/** What people can choose from. The directory has more categories, many with two or three channels. */
export const KINDS: Kind[] = [
  { slug: "news", name: "News", covers: ["news", "business", "weather"], lead: "Rolling news, business and weather, from world services to the station of one region." },
  { slug: "general", name: "General", covers: ["general", "public"], lead: "Channels with a bit of everything: news at eight, talk shows, local life and whatever the evening brings." },
  { slug: "sports", name: "Sports", covers: ["sports", "auto", "outdoor"], lead: "Free sports channels. Big matches are rare here, because their rights are sold; for those, see the live football page." },
  { slug: "music", name: "Music", covers: ["music"], lead: "Videos, concerts and radio studios with a camera in the corner." },
  { slug: "kids", name: "Kids", covers: ["kids", "animation", "family"], lead: "Cartoons and programs for children and families." },
  { slug: "entertainment", name: "Entertainment", covers: ["entertainment", "comedy"], lead: "Shows, comedy and games." },
  { slug: "movies", name: "Movies", covers: ["movies", "classic"], lead: "Film channels and old favorites from broadcasters that hold the rights. There are few, because most film channels are paid." },
  { slug: "documentary", name: "Documentary and learning", covers: ["documentary", "education", "science", "travel"], lead: "Documentaries, school television and lectures." },
  { slug: "culture", name: "Culture and lifestyle", covers: ["culture", "lifestyle", "cooking", "relax"], lead: "Arts, folk traditions, food and quiet pictures." },
  { slug: "religion", name: "Religion", covers: ["religious"], lead: "Services, prayer and talks from many faiths." },
  { slug: "parliament", name: "Parliament", covers: ["legislative"], lead: "Debates and committees, live from the chamber. Between sittings there is often only a still picture." },
];

export const getKind = (slug: string) => KINDS.find((k) => k.slug === slug);
/** A channel without a category counts as general. */
export const isKind = (c: Pick<Channel, "categories">, kind: Kind) =>
  c.categories.length === 0 ? kind.slug === "general" : c.categories.some((x) => kind.covers.includes(x));
export const kindsOf = (c: Pick<Channel, "categories">): Kind[] => KINDS.filter((k) => isKind(c, k));
