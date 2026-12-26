/** Change this when the site gets a domain of its own. */
export const SITE_URL = "https://atlas-tv.mosesadera777.workers.dev";
export const SITE_NAME = "Atlas TV";
export const CONTACT_EMAIL = "hello@atlas-radio.com";

export const SITE_DESCRIPTION =
  "Free football from the official channels of leagues around the world, and live TV from broadcasters in every corner of the map. No account needed.";

/** Absolute URL for a path on the public site. */
export const absoluteUrl = (path = "/") => (path === "/" ? SITE_URL : `${SITE_URL}${path}`);

/** The day the text of the policy pages was last revised. */
export const PAGES_UPDATED = "2026-12-26";
