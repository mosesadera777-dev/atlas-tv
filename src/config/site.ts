import { PLACE } from "./place.ts";

const PLACES = {
  own: { origin: "https://atlas-tv.mosesadera777.workers.dev", base: "" },
  radio: { origin: "https://atlas-radio.com", base: "/tv" },
};
export const SITE_ORIGIN = PLACES[PLACE].origin;
/** What comes before every path: nothing, or "/tv". Links and pages get it from Next.js. */
export const BASE_PATH = PLACES[PLACE].base;
export const SITE_URL = SITE_ORIGIN + BASE_PATH;
/** For addresses that Next.js does not see, such as those of files and of /api. */
export const withBase = (path: string) => BASE_PATH + path;
export const SITE_NAME = "Atlas TV";
export const CONTACT_EMAIL = "hello@atlas-radio.com";
/** The sister site. The two are built separately, so links to it are normal links, although they share one address. */
export const RADIO_URL = "https://atlas-radio.com";

export const SITE_DESCRIPTION =
  "Live TV from broadcasters around the world, movies that are always running, whole series, new trailers, and football from the official channels of the leagues. Free, no account needed.";

/** Absolute URL for a path on the public site. */
export const absoluteUrl = (path = "/") => (path === "/" ? SITE_URL + (BASE_PATH && "/") : `${SITE_URL}${path}`);

/** The day the text of the policy pages was last revised. */
export const PAGES_UPDATED = "2027-01-01";
