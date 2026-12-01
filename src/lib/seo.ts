import type { Metadata } from "next";
import type { Photo } from "./content";
import { site, siteUrl } from "./site";

type ShareImage = { url: string; width: number; height: number; alt: string };

/** Campos de Open Graph que comparten todas las páginas. */
export const baseOpenGraph = { type: "website", locale: "es_CO", siteName: site.name } as const;

/** Imagen para compartir del sitio. La genera src/app/opengraph-image.tsx. */
export const defaultShareImage: ShareImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Day’s Cakes & Brunch: tortas personalizadas con domicilio en Barranquilla y Soledad",
};

/** Usa una foto del sitio como imagen al compartir el enlace. */
export function photoShareImage({ src, alt }: Photo): ShareImage {
  return { url: src.src, width: src.width, height: src.height, alt };
}

type PageMetadataInput = {
  title: string;
  description: string;
  /** Ruta de la página, por ejemplo "/tortas". */
  path: string;
  image?: ShareImage;
};

/**
 * Metadatos de una página interna. Next no combina los bloques openGraph y twitter del layout:
 * los reemplaza enteros, así que aquí se repiten los campos comunes y la imagen.
 */
export function pageMetadata({ title, description, path, image = defaultShareImage }: PageMetadataInput): Metadata {
  const shareTitle = `${title} · ${site.name}`;
  // En X, una foto vertical se ve mejor en la tarjeta pequeña que recortada en la grande.
  const card = image.width > image.height ? "summary_large_image" : "summary";

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...baseOpenGraph, url: path, title: shareTitle, description, images: [image] },
    twitter: { card, title: shareTitle, description, images: [image] },
  };
}

export type Crumb = { label: string; href?: string };

/** Ruta de navegación en datos estructurados. El paso sin `href` es la página actual. */
export function breadcrumbJsonLd(items: Crumb[], path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: new URL(item.href ?? path, siteUrl).href,
    })),
  };
}
