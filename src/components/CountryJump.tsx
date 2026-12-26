"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { getCountry } from "@/lib/countries";
import CountryPicker from "./CountryPicker";

/** Type a country or capital, go to its page. */
/** `codes` are the countries that have a page. */
export default function CountryJump({ codes }: { codes: string[] }) {
  const router = useRouter();
  const countries = useMemo(() => codes.map((c) => getCountry(c)!), [codes]);
  return (
    <CountryPicker
      countries={countries}
      selected=""
      label="Find a country or capital"
      onSelect={(code) => {
        const country = getCountry(code);
        if (country) router.push(`/country/${country.slug}`);
      }}
    />
  );
}
