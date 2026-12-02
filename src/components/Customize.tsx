import Image from "next/image";
import Link from "next/link";
import { DESIGN_PATH } from "@/lib/configurator/design";
import { customizePhotos, customizeSteps } from "@/lib/content";
import { external, waMessages, whatsappUrl } from "@/lib/site";
import { buttonClass } from "@/lib/ui";
import { ArrowIcon, ChatIcon } from "./icons";
import { SectionHeading } from "./SectionHeading";

export function Customize() {
  return (
    <section id="personaliza" aria-labelledby="personaliza-titulo" className="bg-white py-20 lg:py-24">
      {/* En el DOM va primero el texto; en escritorio el collage se muestra a la izquierda. */}
      <div className="page-wrap flex flex-col gap-12 lg:flex-row-reverse lg:items-center lg:gap-16">
        <div className="flex min-w-0 flex-col gap-8 lg:flex-1">
          <SectionHeading
            id="personaliza-titulo"
            align="start"
            script="hecha para ti"
            title="Personaliza tu torta"
            intro="Cuéntanos qué celebras y la diseñamos contigo, del sabor al último detalle."
          />

          <ol className="flex flex-col gap-5">
            {customizeSteps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-lavender font-serif text-[22px] font-semibold text-accent-dark"
                >
                  {index + 1}
                </span>
                <div className="flex flex-col gap-1 pt-1.5">
                  <h3 className="text-lg font-semibold leading-snug">{step.title}</h3>
                  <p className="text-[15px] leading-relaxed text-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href={DESIGN_PATH} className={buttonClass("primary", "lg", "w-full sm:w-auto")}>
              Diséñala en 3D
              <ArrowIcon className="size-[18px]" />
            </Link>
            <a
              href={whatsappUrl(waMessages.quote)}
              {...external}
              className={buttonClass("outline", "lg", "w-full sm:w-auto")}
            >
              <ChatIcon className="size-[18px]" />
              Cotizar por WhatsApp
            </a>
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4 lg:flex-1">
          <Image
            src={customizePhotos.wide.src}
            alt={customizePhotos.wide.alt}
            sizes="(min-width: 1024px) 616px, 90vw"
            placeholder="blur"
            className="col-span-2 h-[clamp(220px,40vw,340px)] w-full rounded-card object-cover"
          />
          <div className="relative min-h-[180px] overflow-hidden rounded-card sm:min-h-[220px]">
            <Image
              src={customizePhotos.detail.src}
              alt={customizePhotos.detail.alt}
              fill
              sizes="(min-width: 1024px) 300px, 45vw"
              placeholder="blur"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-end gap-2 rounded-card bg-lavender p-5 sm:p-6">
            <p className="font-script text-[32px] leading-none text-accent sm:text-[36px]">Regala amor</p>
            <p className="text-sm leading-snug text-accent-dark sm:text-[15px]">
              Caja y tarjeta con tu mensaje, lista para sorprender.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
