export interface NavItem {
  href: string;
  label: string;
  /** In the menu and the footer, but not in the bar at the top, which is full. */
  menuOnly?: true;
}

export const BROWSE_NAV: NavItem[] = [
  { href: "/movies", label: "Movies" },
  { href: "/series", label: "Series" },
  { href: "/streaming", label: "Streaming" },
  { href: "/discover", label: "Discover" },
  { href: "/new", label: "New" },
  { href: "/box-office", label: "Box office", menuOnly: true },
  { href: "/series/new", label: "Air schedule", menuOnly: true },
  { href: "/channels", label: "Live TV" },
  { href: "/countries", label: "Countries", menuOnly: true },
  { href: "/trailers", label: "Trailers" },
  { href: "/live", label: "Live matches" },
  { href: "/football", label: "Football" },
  { href: "/predictor", label: "Predictor" },
];

export const ABOUT_NAV: NavItem[] = [{ href: "/about", label: "About", menuOnly: true }];

/** Policy pages. They must stay reachable from every page. */
export const LEGAL_NAV: NavItem[] = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/copyright", label: "Copyright and removal" },
];
