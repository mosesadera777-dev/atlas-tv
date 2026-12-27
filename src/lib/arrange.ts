/** "" is the order the list comes in. */
export type Order = "" | "new" | "year-down" | "year-up" | "a-z" | "z-a";
export const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "#"];

/** Without "The", as in a library, and without quotation marks. */
const sortName = (name: string) => name.replace(/^[^\p{L}\p{N}]+/u, "").replace(/^(the|an?)\s+(?=\S)/i, "");
/** The first letter from A to Z. Numbers and other alphabets are under "#". */
export function letterOf(name: string): string {
  const first = sortName(name).normalize("NFD").replace(/\p{M}/gu, "").charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : "#";
}
/** "2026" is one year, "1990s" ten. */
export const inYears = (year: number | undefined, choice: string) => year !== undefined && (choice.endsWith("s") ? Math.floor(year / 10) === Number(choice.slice(0, 3)) : year === Number(choice));

/** What has no year comes last, in both directions. */
export function arrange<T>(list: T[], order: Order, name: (x: T) => string, year: (x: T) => number | undefined): T[] {
  if (order === "" || order === "new") return list;
  const abc = new Intl.Collator("en", { sensitivity: "base", numeric: true });
  const byName = (a: T, b: T) => Number(letterOf(name(a)) === "#") - Number(letterOf(name(b)) === "#") || abc.compare(sortName(name(a)), sortName(name(b)));
  if (order === "a-z") return [...list].sort(byName);
  if (order === "z-a") return [...list].sort((a, b) => byName(b, a));
  const none = order === "year-down" ? -Infinity : Infinity;
  const way = order === "year-down" ? -1 : 1;
  return [...list].sort((a, b) => {
    const [x, y] = [year(a) ?? none, year(b) ?? none];
    return x === y ? byName(a, b) : (x - y) * way;
  });
}
