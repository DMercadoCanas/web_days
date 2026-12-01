import Link from "next/link";
import { navLinks } from "@/lib/content";
import { external, whatsappUrl } from "@/lib/site";
import { buttonClass } from "@/lib/ui";
import { ChatIcon } from "./icons";
import { Logo } from "./Logo";
import { NavMenu } from "./NavMenu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line-soft bg-white">
      <nav aria-label="Principal" className="page-wrap flex items-center justify-between gap-4 py-2.5 lg:py-3.5">
        <Link href="/" aria-label="Day’s Cakes & Brunch, inicio" className="shrink-0 rounded-lg">
          <Logo className="text-[40px] lg:text-[46px]" />
        </Link>

        <NavMenu>
          <ul className="flex flex-col lg:mx-auto lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-7 lg:gap-y-2">
            {navLinks.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="flex min-h-12 items-center border-b border-line-soft text-base font-medium text-ink transition-colors hover:text-accent lg:min-h-0 lg:border-0 lg:py-1 lg:text-[15px]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <a href={whatsappUrl()} {...external} className={buttonClass("primary", "md", "mt-5 lg:mt-0")}>
            <ChatIcon className="size-[18px]" />
            Pedir por WhatsApp
          </a>
        </NavMenu>
      </nav>
    </header>
  );
}
