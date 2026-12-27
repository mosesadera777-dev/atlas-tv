"use client";

import { LETTERS, type Order } from "@/lib/arrange";

const ORDERS: [Order, string][] = [
  ["", "Newest here first"],
  ["year-down", "Year, newest first"],
  ["year-up", "Year, oldest first"],
  ["a-z", "Title, A to Z"],
  ["z-a", "Title, Z to A"],
];
const WATCHED: typeof ORDERS = [["", "Most watched first"], ["new", "Newest here first"], ...ORDERS.slice(1)];
/** Of the day of the build, so that server and browser agree. */
const NOW = Number(process.env.BUILD_YEAR ?? 2026);
const YEARS = [...Array.from({ length: NOW - 2019 }, (_, i) => String(NOW - i)), "2010s", "2000s", "1990s", "1980s", "1970s", "1960s", "1950s", "1940s", "1930s", "1920s", "1910s", "1900s"];

interface Props {
  order: Order;
  onOrder: (value: Order) => void;
  year: string;
  onYear: (value: string) => void;
  yearLabel: string;
  letter: string;
  onLetter: (value: string) => void;
  /** The list comes with the most watched first. */
  watched?: boolean;
  /** Letters that something begins with, once the whole list is there. */
  has?: Set<string>;
}
/** Order, year and first letter, for lists of films and series. */
export default function Arrange({ order, onOrder, year, onYear, yearLabel, letter, onLetter, has, watched = false }: Props) {
  return (
    <div className="mb-5">
      <div className="grid gap-2 min-[30rem]:grid-cols-2 sm:max-w-xl">
        <select value={order} onChange={(e) => onOrder(e.target.value as Order)} aria-label="Order" className="field">
          {(watched ? WATCHED : ORDERS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select value={year} onChange={(e) => onYear(e.target.value)} aria-label={yearLabel} className="field">
          <option value="">Any year</option>
          {YEARS.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </div>
      <div role="group" aria-label="First letter" className="mt-3 flex flex-wrap gap-1">
        {["", ...LETTERS].map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={letter === l}
            aria-label={l === "" ? "All letters" : l === "#" ? "Numbers and other alphabets" : l}
            onClick={() => onLetter(l)}
            disabled={l !== "" && l !== letter && has?.has(l) === false}
            className={`flex h-9 min-w-9 items-center justify-center rounded-sm border px-2 text-sm font-semibold disabled:cursor-default disabled:opacity-35 ${letter === l ? "border-needle bg-needle text-on-needle" : "border-line hover:border-line-strong"}`}
          >
            {l || "All"}
          </button>
        ))}
      </div>
    </div>
  );
}
