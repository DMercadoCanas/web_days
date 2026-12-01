import Image from "next/image";
import { featuredCakes, moreFlavors } from "@/lib/content";
import { external, waMessages, whatsappUrl } from "@/lib/site";
import { SectionHeading } from "./SectionHeading";

export function FeaturedCakes() {
  return (
    <section id="tortas" aria-labelledby="tortas-titulo" className="bg-tint py-20 lg:py-24">
      <div className="page-wrap flex flex-col gap-12">
        <SectionHeading
          id="tortas-titulo"
          script="favoritas"
          title="Las más pedidas"
          intro="Las tortas que más nos piden en Instagram. Todas se pueden personalizar con tu mensaje, flores o toppers."
        />

        <ul className="grid gap-6 min-[560px]:grid-cols-2 lg:grid-cols-4">
          {featuredCakes.map((cake) => (
            <li key={cake.slug}>
              <article className="flex h-full flex-col overflow-hidden rounded-card bg-white shadow-card">
                <Image
                  src={cake.photo.src}
                  alt={cake.photo.alt}
                  sizes="(min-width: 1360px) 306px, (min-width: 1024px) 23vw, (min-width: 560px) 45vw, 90vw"
                  placeholder="blur"
                  className="aspect-square w-full object-cover"
                />
                <div className="flex flex-1 flex-col gap-2 px-[22px] pb-6 pt-5">
                  <p className="text-xs font-semibold uppercase tracking-[.14em] text-teal">{cake.tag}</p>
                  <h3 className="font-serif text-[26px] font-semibold leading-tight">{cake.name}</h3>
                  <p className="text-[15px] leading-[1.55] text-muted">{cake.description}</p>
                  <a
                    href={whatsappUrl(waMessages.cake(cake.orderAs))}
                    {...external}
                    className="mt-auto inline-flex min-h-8 items-center gap-1 self-start pt-1 text-[15px] font-medium text-accent transition-colors hover:text-accent-dark"
                  >
                    Pedir esta torta <span aria-hidden="true">→</span>
                    <span className="sr-only">: {cake.name}, por WhatsApp</span>
                  </a>
                </div>
              </article>
            </li>
          ))}
        </ul>

        <p className="text-center text-[15px] text-muted">
          También: {moreFlavors.join(" · ")} ·{" "}
          <a
            href={whatsappUrl(waMessages.flavors)}
            {...external}
            className="text-accent underline underline-offset-4 transition-colors hover:text-accent-dark"
          >
            pregunta por más sabores
          </a>
        </p>
      </div>
    </section>
  );
}
