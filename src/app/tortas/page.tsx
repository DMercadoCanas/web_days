import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CakeCard, FOUR_COLUMN_SIZES } from "@/components/CakeCard";
import { ContactCta } from "@/components/ContactCta";
import { Customize } from "@/components/Customize";
import { JsonLd } from "@/components/JsonLd";
import { MiniCakes } from "@/components/MiniCakes";
import { MoreFlavors } from "@/components/MoreFlavors";
import { SectionHeading } from "@/components/SectionHeading";
import { cakes } from "@/lib/catalog";
import { breadcrumbJsonLd, pageMetadata, type Crumb } from "@/lib/seo";
import { hasPublicUrl, site } from "@/lib/site";

const path = "/tortas";
const crumbs: Crumb[] = [{ label: "Inicio", href: "/" }, { label: "Tortas" }];
const cakeNames = new Intl.ListFormat("es").format(cakes.map((cake) => cake.name.toLowerCase()));

export const metadata: Metadata = pageMetadata({
  title: "Catálogo de tortas",
  description: `Tortas personalizadas hechas a mano: ${cakeNames}. Domicilio en ${site.areas.join(" y ")} y pedidos por WhatsApp.`,
  path,
});

export default function CatalogPage() {
  return (
    <>
      {hasPublicUrl ? <JsonLd data={breadcrumbJsonLd(crumbs, path)} /> : null}

      <section aria-labelledby="catalogo-titulo" className="bg-tint pb-20 pt-6 lg:pb-24 lg:pt-8">
        <div className="page-wrap flex flex-col gap-10 lg:gap-12">
          <Breadcrumbs items={crumbs} />
          <SectionHeading
            as="h1"
            id="catalogo-titulo"
            script="nuestras tortas"
            title="Catálogo de tortas"
            intro="Todas se hacen por encargo y se pueden personalizar con tu mensaje, flores o toppers. Elige una para ver los detalles y pedirla por WhatsApp."
          />

          <ul className="grid gap-6 min-[560px]:grid-cols-2 lg:grid-cols-4">
            {cakes.map((cake) => (
              <li key={cake.slug}>
                <CakeCard cake={cake} headingLevel="h2" sizes={FOUR_COLUMN_SIZES} />
              </li>
            ))}
          </ul>

          <MoreFlavors />
        </div>
      </section>

      <Customize />
      <MiniCakes />
      <ContactCta />
    </>
  );
}
