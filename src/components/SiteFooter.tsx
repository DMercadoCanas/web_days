import { cacheLife } from "next/cache";
import { site } from "@/lib/site";
import { Logo } from "./Logo";

// Con Cache Components, la fecha debe leerse dentro de "use cache".
async function getCurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const year = await getCurrentYear();

  return (
    <footer className="bg-ink pb-28 pt-11 text-footer-text lg:pb-11">
      <div className="page-wrap flex flex-col items-center gap-5 text-center md:flex-row md:flex-wrap md:justify-between md:gap-6 md:text-left">
        <Logo tone="dark" className="text-[44px]" />
        <p className="font-serif text-[22px] font-medium italic">{site.tagline}</p>
        <p className="text-sm text-footer-muted">
          © {year} {site.name} · Barranquilla, Colombia
        </p>
      </div>
    </footer>
  );
}
