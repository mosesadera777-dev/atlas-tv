const number = new Intl.NumberFormat("en-US");
const list = new Intl.ListFormat("en-GB", { type: "conjunction" }); // "a, b and c"

export const formatNumber = (n: number): string => number.format(n);

/** "1 station", "24 stations" */
export const count = (n: number, one: string, many = `${one}s`): string => `${formatNumber(n)} ${n === 1 ? one : many}`;

export const inWords = (items: string[]): string => list.format(items);

/** "2026-12-24", with or without a time behind it, as "24 December 2026" */
export const formatDate = (day: string): string =>
  new Date(`${day.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "1.3° S, 36.8° E" */
export const formatPosition = (lat: number, lon: number): string =>
  `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? "S" : "N"}, ${Math.abs(lon).toFixed(1)}° ${lon < 0 ? "W" : "E"}`;

/** "$41.9 million", "$2.54 billion" */
export const formatMillions = (dollars: number) => (dollars >= 1e9 ? `$${(dollars / 1e9).toLocaleString("en", { maximumFractionDigits: 2 })} billion` : dollars >= 1e6 ? `$${(dollars / 1e6).toLocaleString("en", { maximumFractionDigits: 1 })} million` : `$${dollars.toLocaleString("en")}`);
