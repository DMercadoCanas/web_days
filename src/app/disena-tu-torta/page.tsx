import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Configurator } from "@/components/configurator/Configurator";
import { ContactCta } from "@/components/ContactCta";
import { JsonLd } from "@/components/JsonLd";
import { SectionHeading } from "@/components/SectionHeading";
import { DESIGN_PATH } from "@/lib/configurator/design";
import { breadcrumbJsonLd, pageMetadata, type Crumb } from "@/lib/seo";
import { hasPublicUrl, site } from "@/lib/site";

const path = DESIGN_PATH;
const crumbs: Crumb[] = [{ label: "Inicio", href: "/" }, { label: "Diseña tu torta" }];

export const metadata: Metadata = pageMetadata({
  title: "Diseña tu torta en 3D",
  description: `Elige forma, sabor, cobertura, flores, perlas, topper y mensaje, mira tu torta en 3D y pídela por WhatsApp. Domicilio en ${site.areas.join(" y ")}.`,
  path,
});

export default function DesignPage() {
  return (
    <>
      {hasPublicUrl ? <JsonLd data={breadcrumbJsonLd(crumbs, path)} /> : null}

      <section aria-labelledby="disena-titulo" className="bg-tint pb-16 pt-6 lg:pb-24 lg:pt-8">
        <div className="page-wrap">
          <Configurator
            intro={
              <div className="flex flex-col gap-6">
                <Breadcrumbs items={crumbs} />
                <SectionHeading
                  as="h1"
                  id="disena-titulo"
                  align="start"
                  script="a tu gusto"
                  title="Diseña tu torta"
                  intro="Elige forma, sabor, cobertura y decoración, y mírala en 3D mientras la armas. Cuando te guste, nos la pides por WhatsApp."
                />
              </div>
            }
          />
        </div>
      </section>

      <ContactCta />
    </>
  );
}
