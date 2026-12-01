import Image from "next/image";
import Link from "next/link";
import type { Cake } from "@/lib/catalog";
import { external, waMessages, whatsappUrl } from "@/lib/site";
import { ArrowIcon, ChatIcon } from "./icons";

/** Valores de `sizes` para la foto según cuántas tarjetas caben por fila. */
export const FOUR_COLUMN_SIZES = "(min-width: 1360px) 306px, (min-width: 1024px) 23vw, (min-width: 560px) 45vw, 90vw";
export const THREE_COLUMN_SIZES = "(min-width: 1360px) 416px, (min-width: 1024px) 30vw, (min-width: 560px) 45vw, 90vw";

type CakeCardProps = {
  cake: Cake;
  sizes: string;
  /** h2 cuando las tarjetas son el contenido principal de la página; h3 dentro de una sección. */
  headingLevel?: "h2" | "h3";
};

/**
 * Tarjeta de una torta. Toda la tarjeta abre la ficha (el enlace del nombre se estira con
 * `after:inset-0`); el enlace de WhatsApp queda por encima para pedir sin pasar por la ficha.
 */
export function CakeCard({ cake, sizes, headingLevel: Heading = "h3" }: CakeCardProps) {
  const [photo] = cake.photos;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-card bg-white shadow-card transition-shadow duration-300 hover:shadow-float">
      <div className="overflow-hidden">
        <Image
          src={photo.src}
          alt={photo.alt}
          sizes={sizes}
          placeholder="blur"
          className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-2 px-[22px] pb-6 pt-5">
        <p className="text-xs font-semibold uppercase tracking-[.14em] text-teal">{cake.tag}</p>
        <Heading className="font-serif text-[26px] font-semibold leading-tight">
          {/* prefetch: la ficha es estática y llega completa antes del clic, sin esqueleto. */}
          <Link
            href={`/tortas/${cake.slug}`}
            prefetch={true}
            className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:ring-[3px] focus-visible:after:ring-inset focus-visible:after:ring-accent"
          >
            {cake.name}
          </Link>
        </Heading>
        <p className="text-[15px] leading-[1.55] text-muted">{cake.summary}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-5 pt-1">
          <span
            aria-hidden="true"
            className="inline-flex min-h-8 items-center gap-1.5 text-[15px] font-medium text-accent transition-colors group-hover:text-accent-dark"
          >
            Ver detalles
            <ArrowIcon className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </span>
          <a
            href={whatsappUrl(waMessages.cake(cake.orderAs))}
            {...external}
            className="relative z-10 inline-flex min-h-8 items-center gap-1.5 text-[15px] text-muted underline-offset-4 transition-colors hover:text-accent hover:underline"
          >
            <ChatIcon className="size-4" />
            Pedir por WhatsApp
            <span className="sr-only">: {cake.name}</span>
          </a>
        </div>
      </div>
    </article>
  );
}
