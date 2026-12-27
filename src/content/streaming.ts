const ALL = "netflix hbo prime disney apple";
const NO_HBO = "netflix prime disney apple";
const NO_APPLE = "netflix hbo prime disney";
const NO_DISNEY = "netflix hbo prime apple";
const THREE = "netflix prime apple";
/** Where the Streaming Availability API knows official top lists, and of which services. From its documentation, 27 December 2026. */
const LISTS: [countries: string, services: string][] = [
  ["us", `${ALL} hulu paramount`],
  ["ar au at be br bg cl co cz dk fi fr de hk hu ie it lt my mx nl no pa ph pl pt sg es se ch tr gb", ALL],
  ["ca gr jp nz za kr", NO_HBO],
  ["bo cr hr sv gt hn is mk ro rs ve", NO_APPLE],
  ["cy id il md th", NO_DISNEY],
  ["eg in qa sa ua ae", THREE],
  ["ee lv", "netflix hbo disney apple"],
  ["ec pe si", "netflix hbo disney"],
  ["ma", "netflix prime"],
  ["az sk", "netflix"],
  ["vn", "netflix apple"],
];
const BY_COUNTRY = new Map(LISTS.flatMap(([countries, services]) => countries.split(" ").map((c) => [c, services.split(" ")] as const)));
/** Undefined for countries that are not covered, among them Kenya, Tanzania, Uganda and Nigeria. */
export const servicesIn = (country: string): string[] | undefined => BY_COUNTRY.get(country.toLowerCase());
export const COVERED = [...BY_COUNTRY.keys()];
