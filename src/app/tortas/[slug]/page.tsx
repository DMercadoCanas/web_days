import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CakeCard, THREE_COLUMN_SIZES } from "@/components/CakeCard";
import { ContactCta } from "@/components/ContactCta";
import { ArrowIcon, ChatIcon } from "@/components/icons";
import { JsonLd } from "@/components/JsonLd";
import { SectionHeading } from "@/components/SectionHeading";
import { cakeFacts, cakes, getCake, otherCakes } from "@/lib/catalog";
import { designPath, presetDesign } from "@/lib/configurator/design";
import { cx } from "@/lib/cx";
import { breadcrumbJsonLd, pageMetadata, photoShareImage, type Crumb } from "@/lib/seo";
import { external, hasPublicUrl, site, waMessages, whatsappUrl } from "@/lib/site";
import { buttonClass } from "@/lib/ui";

type Params = PageProps<"/tortas/[slug]">["params"];

// La ficha tiene que salir completa del prerender. Así, para un slug que no está en el catálogo,
// Next arma la página entera antes de responder y notFound() llega como un 404 de verdad
// (sin esto, envía primero el esqueleto con estado 200 y el 404 solo queda como «noindex»).
export const ensureStatic = "navigation";

// Una ficha por torta del catálogo, generada al compilar.
export function generateStaticParams() {
  return cakes.map((cake) => ({ slug: cake.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tortas/[slug]">): Promise<Metadata> {
  const cake = getCake((await params).slug);
  if (!cake) return {};

  return pageMetadata({
    title: cake.name,
    description: `${cake.summary} Hecha a mano, con domicilio en ${site.areas.join(" y ")}.`,
    path: `/tortas/${cake.slug}`,
    image: photoShareImage(cake.photos[0]),
  });
}

export default function CakePage({ params }: PageProps<"/tortas/[slug]">) {
  // El slug se lee dentro de Suspense: al navegar sin prefetch se ve el esqueleto al instante.
  return (
    <>
      <Suspense fallback={<CakeDetailSkeleton />}>
        <CakeDetail params={params} />
      </Suspense>
      <ContactCta />
    </>
  );
}

async function CakeDetail({ params }: { params: Params }) {
  const cake = getCake((await params).slug);
  if (!cake) notFound();

  const path = `/tortas/${cake.slug}`;
  const crumbs: Crumb[] = [
    { label: "Inicio", href: "/" },
    { label: "Tortas", href: "/tortas" },
    { label: cake.name },
  ];
  const [mainPhoto, ...morePhotos] = cake.photos;
  const facts = [{ term: "En la foto", text: cake.inPhoto }, ...cakeFacts];
  const others = otherCakes(cake.slug);

  return (
    <>
      {hasPublicUrl ? <JsonLd data={breadcrumbJsonLd(crumbs, path)} /> : null}

      <section aria-labelledby="torta-titulo" className="bg-white pb-20 pt-6 lg:pb-24 lg:pt-8">
        <div className="page-wrap flex flex-col gap-8 lg:gap-10">
          <Breadcrumbs items={crumbs} />

          <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
            {/* El arco de la foto escala con el ancho del marco (unidades cqw). */}
            <div className="@container mx-auto flex w-full max-w-[420px] flex-col gap-3">
              <Image
                src={mainPhoto.src}
                alt={mainPhoto.alt}
                sizes="(min-width: 470px) 420px, 90vw"
                loading="eager"
                fetchPriority="high"
                placeholder="blur"
                className="aspect-[3/4] w-full rounded-[50cqw_50cqw_28px_28px] object-cover shadow-float"
              />
              {morePhotos.length > 0 ? (
                <ul className="grid grid-cols-3 gap-3">
                  {morePhotos.map((photo) => (
                    <li key={photo.src.src}>
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        sizes="(min-width: 470px) 132px, 28vw"
                        placeholder="blur"
                        className="aspect-square w-full rounded-2xl object-cover"
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="mx-auto flex w-full max-w-[560px] flex-col gap-7 lg:mx-0">
              <div className="flex flex-col gap-3">
                <p className="text-[13px] font-semibold uppercase tracking-[.16em] text-teal">{cake.tag}</p>
                <h1 id="torta-titulo" className="font-serif text-[clamp(42px,5vw,68px)] font-medium leading-[1.02]">
                  {cake.name}
                </h1>
                <p className="text-[17px] leading-relaxed text-muted sm:text-lg">{cake.summary}</p>
              </div>

              <dl className="border-t border-line">
                {facts.map((fact) => (
                  <div key={fact.term} className="flex flex-col gap-1 border-b border-line py-4 sm:flex-row sm:gap-6">
                    <dt className="shrink-0 font-semibold sm:w-32">{fact.term}</dt>
                    <dd className="leading-relaxed text-muted">{fact.text}</dd>
                  </div>
                ))}
              </dl>

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <a
                  href={whatsappUrl(waMessages.cake(cake.orderAs))}
                  {...external}
                  className={buttonClass("primary", "lg", "w-full sm:w-auto")}
                >
                  <ChatIcon className="size-[18px]" />
                  Pedir por WhatsApp
                </a>
                <Link
                  href={designPath(presetDesign(cake.design))}
                  className={buttonClass("outline", "lg", "w-full sm:w-auto")}
                >
                  Personalízala en 3D
                  <ArrowIcon className="size-[18px]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {others.length > 0 ? (
        <section aria-labelledby="otras-titulo" className="bg-tint py-20 lg:py-24">
          <div className="page-wrap flex flex-col gap-12">
            <SectionHeading id="otras-titulo" script="también te pueden gustar" title="Otras tortas" />
            <ul className="grid gap-6 min-[560px]:grid-cols-2 lg:grid-cols-3">
              {others.map((other, index) => (
                // Por debajo de lg caben dos por fila: la tercera se oculta para no dejarla sola.
                <li key={other.slug} className={cx(index > 1 && "max-lg:hidden")}>
                  <CakeCard cake={other} sizes={THREE_COLUMN_SIZES} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  );
}

/** Silueta de la ficha mientras llega su contenido. */
function CakeDetailSkeleton() {
  return (
    <section aria-hidden="true" className="bg-white pb-20 pt-6 lg:pb-24 lg:pt-8">
      <div className="page-wrap flex flex-col gap-8 motion-safe:animate-pulse lg:gap-10">
        <div className="h-7 w-56 max-w-full rounded-full bg-line-soft" />
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="@container mx-auto w-full max-w-[420px]">
            <div className="aspect-[3/4] w-full rounded-[50cqw_50cqw_28px_28px] bg-lavender" />
          </div>
          <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 lg:mx-0">
            <div className="h-4 w-36 rounded-full bg-line-soft" />
            <div className="h-14 w-4/5 rounded-2xl bg-line-soft" />
            <div className="h-5 w-full rounded-full bg-line-soft" />
            <div className="h-5 w-2/3 rounded-full bg-line-soft" />
          </div>
        </div>
      </div>
    </section>
  );
}
