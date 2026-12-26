import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export const metadata: Metadata = { title: "No picture here" };

export default function NotFound() {
  return (
    <main className="shell pt-16 sm:pt-24">
      <Link href="/" aria-label="Atlas TV, home">
        <Logo />
      </Link>
      <h1 className="display mt-14 text-4xl sm:text-6xl">No picture here</h1>
      <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-muted">The page you asked for has moved or never existed.</p>
      <p className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="key key-main min-h-12 px-6 text-base">
          Go to the front page
        </Link>
        <Link href="/football" className="key min-h-12 px-6 text-base">
          Football
        </Link>
        <Link href="/countries" className="key min-h-12 px-6 text-base">
          TV by country
        </Link>
      </p>
    </main>
  );
}
