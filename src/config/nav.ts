export interface NavItem {
  href: string;
  label: string;
}

export const BROWSE_NAV: NavItem[] = [
  { href: "/live", label: "Live" },
  { href: "/football", label: "Football" },
  { href: "/predictor", label: "Predictor" },
  { href: "/countries", label: "TV by country" },
];

export const ABOUT_NAV: NavItem[] = [{ href: "/about", label: "About" }];

/** Policy pages. They must stay reachable from every page. */
export const LEGAL_NAV: NavItem[] = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/copyright", label: "Copyright and removal" },
];
