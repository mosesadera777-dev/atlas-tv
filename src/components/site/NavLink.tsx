"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SECTIONS: Record<string, string> = {
  "/channels": "/kind/",
  "/countries": "/country/",
  "/movies": "/movies/",
  "/series": "/series/",
  "/football": "/league/",
  "/predictor": "/predictor/",
};

/** A header link that knows when its section is open. */
export default function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const path = usePathname();
  const active = path === href || (SECTIONS[href] !== undefined && path.startsWith(SECTIONS[href]));
  return (
    <Link
      href={href}
      aria-current={path === href ? "page" : active ? "true" : undefined}
      className={`relative flex h-full items-center whitespace-nowrap px-1.5 text-[0.95rem] xl:px-2.5 font-medium transition-colors hover:text-ink ${
        active ? "text-ink" : "text-muted"
      }`}
    >
      {children}
      {active && <span aria-hidden="true" className="absolute inset-x-1.5 bottom-0 xl:inset-x-2.5 h-[3px] bg-needle" />}
    </Link>
  );
}
