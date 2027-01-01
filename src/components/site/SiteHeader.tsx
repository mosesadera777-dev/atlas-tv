import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ABOUT_NAV, BROWSE_NAV } from "@/config/nav";
import BandSwitch from "./BandSwitch";
import NavLink from "./NavLink";
import SiteMenu from "./SiteMenu";
import ThemeSwitch from "./ThemeSwitch";

export default function SiteHeader() {
  return (
    <header className="site-header relative z-30 border-b border-line bg-bg pt-safe">
      <BandSwitch />
      <div className="shell flex h-16 items-center gap-2">
        <Link href="/" aria-label="Atlas TV, home" className="mr-auto rounded-sm lg:mr-6">
          <Logo />
        </Link>
        <nav aria-label="Main" className="mr-auto hidden h-full items-stretch lg:flex">
          {[...BROWSE_NAV, ...ABOUT_NAV].filter((item) => !item.menuOnly).map((item) => (
            <span key={item.href} className={item.wideOnly ? "hidden xl:contents" : "contents"}>
              <NavLink href={item.href}>{item.label}</NavLink>
            </span>
          ))}
        </nav>
        <div className="hidden lg:block">
          <ThemeSwitch compact />
        </div>
        <SiteMenu />
      </div>
    </header>
  );
}
