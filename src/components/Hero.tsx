import Image from "next/image";
import Link from "next/link";
import { DESIGN_PATH } from "@/lib/configurator/design";
import { heroPhotos } from "@/lib/content";
import { buttonClass } from "@/lib/ui";
import { ArrowIcon, ChatIcon, TruckIcon } from "./icons";

export function Hero() {
  return (
    <section id="inicio" aria-labelledby="inicio-titulo" className="bg-white pb-16 pt-10 lg:pb-20 lg:pt-14">
      <div className="page-wrap flex flex-col gap-12 lg:flex-row lg:items-center lg:gap-14">
        <div className="flex min-w-0 flex-col gap-6 lg:flex-[1.05]">
          <p className="text-[13px] font-semibold uppercase tracking-[.18em] text-teal">
            {/* Espacios sin corte antes de "·" para que ninguna línea empiece con el punto. */}
            Tortas personalizadas{"\u00a0"}· Brownies{"\u00a0"}· Postres
          </p>
          <h1 id="inicio-titulo" className="font-serif text-[clamp(44px,6vw,84px)] font-medium leading-[1.02]">
            Sonríe, hoy voy a <span className="font-script text-[1.12em] font-normal text-lilac-text">endulzar</span>{" "}
            tu día
          </h1>
          <p className="max-w-[520px] text-[17px] leading-relaxed text-muted sm:text-[19px] sm:leading-[1.6]">
            Tortas hechas a mano en Barranquilla, con el brownie como protagonista y diseños que se roban la mesa:
            corazones vintage, flores naturales y detalles dorados.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href={DESIGN_PATH} className={buttonClass("primary", "lg", "w-full sm:w-auto")}>
              Diseña tu torta en 3D
              <ArrowIcon className="size-[18px]" />
            </Link>
            <a href="#tortas" className={buttonClass("outline", "lg", "w-full sm:w-auto")}>
              Ver las más pedidas
            </a>
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-7 gap-y-3 text-[15px] text-muted">
            <li className="flex items-center gap-2">
              <TruckIcon className="size-5 shrink-0 text-teal" strokeWidth={1.6} />
              Domicilios en Barranquilla y Soledad
            </li>
            <li className="flex items-center gap-2">
              <ChatIcon className="size-5 shrink-0 text-teal" strokeWidth={1.6} />
              Pedidos por WhatsApp o DM
            </li>
          </ul>
        </div>

        <div className="min-w-0 lg:flex-1">
          {/* Las decoraciones escalan con el ancho del marco (unidades cqw). */}
          <div className="@container relative mx-auto w-full max-w-[600px]">
            <Image
              src={heroPhotos.main.src}
              alt={heroPhotos.main.alt}
              sizes="(min-width: 1024px) 470px, 72vw"
              loading="eager"
              fetchPriority="high"
              placeholder="blur"
              className="mx-auto aspect-[470/580] w-[78%] rounded-[39cqw_39cqw_28px_28px] object-cover"
            />
            <Image
              src={heroPhotos.accent.src}
              alt={heroPhotos.accent.alt}
              sizes="(min-width: 1024px) 176px, 112px"
              placeholder="blur"
              className="absolute bottom-[6%] left-0 aspect-square w-[clamp(104px,29cqw,176px)] rounded-full border-[6px] border-white object-cover shadow-float"
            />
            <p className="absolute right-[1%] top-[7%] flex aspect-square w-[clamp(104px,21cqw,128px)] rotate-[8deg] flex-col items-center justify-center rounded-full bg-lavender text-center shadow-sticker">
              <span className="font-script text-[clamp(26px,5.3cqw,32px)] leading-none text-accent">Best</span>
              <span className="mt-1 text-[clamp(9.5px,1.85cqw,11px)] font-semibold uppercase leading-snug tracking-[.14em] text-accent-dark">
                <span className="block">Brownie</span>
                <span className="block">cake</span>
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
