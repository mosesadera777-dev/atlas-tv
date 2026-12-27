export interface NavItem {
  href: string;
  label: string;
}

export const BROWSE_NAV: NavItem[] = [
  { href: "/new", label: "New" },
  { href: "/channels", label: "Live TV" },
  { href: "/countries", label: "Countries" },
  { href: "/movies", label: "Movies" },
  { href: "/series", label: "Series" },
  { href: "/trailers", label: "Trailers" },
  { href: "/live", label: "Live matches" },
  { href: "/football", label: "Football" },
  { href: "/predictor", label: "Predictor" },
];

export const ABOUT_NAV: NavItem[] = [{ href: "/about", label: "About" }];

/** Policy pages. They must stay reachable from every page. */
export const LEGAL_NAV: NavItem[] = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/copyright", label: "Copyright and removal" },
];
