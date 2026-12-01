import { external, site, whatsappUrl } from "@/lib/site";
import { buttonClass } from "@/lib/ui";
import { ChatIcon, InstagramIcon, MapPinIcon, TikTokIcon } from "./icons";

export function ContactCta() {
  return (
    <section id="contacto" aria-labelledby="contacto-titulo" className="on-accent bg-accent py-20 text-white lg:py-24">
      <div className="page-wrap">
        <div className="mx-auto flex max-w-[880px] flex-col items-center gap-5 text-center">
          <p className="font-script text-[42px] leading-none text-lilac-mist sm:text-[50px]">¿Celebramos?</p>
          <h2 id="contacto-titulo" className="font-serif text-[clamp(36px,4.5vw,60px)] font-medium leading-[1.05]">
            Haz tu pedido por WhatsApp
          </h2>
          <p className="max-w-[600px] text-[17px] leading-relaxed text-lilac-haze sm:text-lg">
            Cuéntanos la fecha, el sabor y la idea. Te respondemos con opciones y precio, y te la llevamos a
            Barranquilla o Soledad.
          </p>
          <a href={whatsappUrl()} {...external} className={buttonClass("light", "xl", "mt-3 w-full sm:w-auto")}>
            <ChatIcon className="size-5" />
            Escribir al {site.whatsapp.display}
          </a>
          <ul className="mt-4 flex flex-wrap justify-center gap-x-7 gap-y-3 text-[15px]">
            <li>
              <a
                href={site.instagram.url}
                {...external}
                className="inline-flex min-h-8 items-center gap-2 underline-offset-4 hover:underline"
              >
                <InstagramIcon className="size-[18px]" />
                {site.instagram.handle}
                <span className="sr-only"> en Instagram</span>
              </a>
            </li>
            <li>
              <a
                href={site.tiktok.url}
                {...external}
                className="inline-flex min-h-8 items-center gap-2 underline-offset-4 hover:underline"
              >
                <TikTokIcon className="size-[18px]" />
                TikTok {site.tiktok.handle}
              </a>
            </li>
            <li className="inline-flex min-h-8 items-center gap-2">
              <MapPinIcon className="size-[18px]" />
              Barranquilla y Soledad
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
