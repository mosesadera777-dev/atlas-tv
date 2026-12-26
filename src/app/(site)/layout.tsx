import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import TvSet from "@/components/TvSet";

/** The player lives in this layout, so the picture keeps going while people browse. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="key key-main fixed left-3 top-3 z-[70] -translate-y-20 focus-visible:translate-y-0">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <TvSet />
    </>
  );
}
