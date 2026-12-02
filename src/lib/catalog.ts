/**
 * Catálogo de tortas: cada torta de `cakes` tiene su ficha en /tortas/<slug>.
 * Por ahora vive aquí (sin base de datos). Más adelante saldrá de una colección de Payload
 * con la misma forma, para que las páginas no cambien.
 */
import brownieCake from "@/assets/img/brownie-cake.jpg";
import fresasConCrema from "@/assets/img/fresas-con-crema.jpg";
import tortaCorazonArequipe from "@/assets/img/torta-corazon-arequipe.jpg";
import trufaChocolate from "@/assets/img/trufa-chocolate.jpg";
import type { Design } from "./configurator/design";
import type { Photo } from "./content";
import { site } from "./site";

export type Cake = {
  /** Final de la URL de la ficha (/tortas/<slug>). Si cambia, los enlaces que ya se compartieron dejan de funcionar. */
  slug: string;
  name: string;
  /** Etiqueta corta sobre el nombre. */
  tag: string;
  /** Una frase para la tarjeta y la ficha. */
  summary: string;
  /** Cómo está decorada la torta de la foto principal. */
  inPhoto: string;
  /** La primera es la principal; las demás salen debajo de ella en la ficha. */
  photos: [Photo, ...Photo[]];
  /** Cómo se nombra la torta en el mensaje de WhatsApp. */
  orderAs: string;
  /** Cómo se parece en el configurador 3D (lo que falte queda como en el diseño por defecto). */
  design: Partial<Design>;
  /** Sale en «Las más pedidas» de la página de inicio. */
  featured: boolean;
};

export const cakes: Cake[] = [
  {
    slug: "brownie-cake",
    name: "Brownie cake",
    tag: "La estrella",
    summary: "Brownie húmedo y chocolatoso, coronado con flores naturales o con tu mensaje.",
    inPhoto: "Margaritas rosadas naturales y topper dorado de cumpleaños.",
    photos: [{ src: brownieCake, alt: "Torta de brownie con margaritas rosadas y topper dorado de cumpleaños" }],
    orderAs: "la Brownie cake",
    design: {
      shape: "redonda",
      flavor: "brownie",
      frosting: "chocolate",
      border: "liso",
      decorations: ["margaritas", "topper"],
      colors: { margaritas: "rosadas" },
    },
    featured: true,
  },
  {
    slug: "brownie-con-arequipe",
    name: "Brownie con arequipe",
    tag: "Corazón vintage",
    summary: "Capas de brownie y arequipe con decorado vintage, perlas y topper dorado.",
    inPhoto: "Corazón vintage rosado con perlas y topper dorado de cumpleaños.",
    photos: [{ src: tortaCorazonArequipe, alt: "Torta corazón rosada con perlas y topper dorado" }],
    orderAs: "la torta de brownie con arequipe (corazón vintage)",
    design: {
      shape: "corazon",
      flavor: "brownie-arequipe",
      frosting: "rosada",
      border: "vintage",
      decorations: ["perlas", "topper"],
    },
    featured: true,
  },
  {
    slug: "trufa-de-chocolate",
    name: "Trufa de chocolate",
    tag: "Para chocolateros",
    summary: "Chocolate intenso con cobertura de trufa, flores naturales y topper a tu gusto.",
    inPhoto: "Margaritas fucsia, florecitas blancas y topper dorado de cumpleaños.",
    photos: [{ src: trufaChocolate, alt: "Torta de trufa de chocolate cubierta de margaritas fucsia" }],
    orderAs: "la torta de trufa de chocolate",
    design: {
      shape: "redonda",
      flavor: "trufa",
      frosting: "chocolate",
      border: "liso",
      decorations: ["margaritas", "florecitas", "topper"],
      colors: { margaritas: "fucsia" },
    },
    featured: true,
  },
  {
    slug: "fresas-con-crema",
    name: "Fresas con crema",
    tag: "Para regalar",
    summary: "Fresas frescas y crema batida, con lazo y caja lista para sorprender.",
    inPhoto: "Fresas frescas, lazo rojo, caja de regalo y tarjeta con mensaje.",
    photos: [{ src: fresasConCrema, alt: "Torta de fresas con crema y lazo rojo junto a una caja de regalo" }],
    orderAs: "la torta de fresas con crema",
    design: {
      shape: "redonda",
      flavor: "fresas-crema",
      frosting: "blanca",
      border: "rosetones",
      decorations: ["florecitas", "fresas", "lazo"],
      colors: { lazo: "rojo" },
    },
    featured: true,
  },
];

export const featuredCakes = cakes.filter((cake) => cake.featured);

/** Sabores que también se hacen pero aún no tienen foto ni ficha. */
export const moreFlavors = ["zanahoria", "Oreo", "Milo"];

/** Filas que se repiten en todas las fichas, después de «En la foto». */
export const cakeFacts = [
  {
    term: "Personalízala",
    text: "Con tu mensaje, flores naturales, toppers dorados o papel comestible con foto.",
  },
  { term: "Precio", text: "Depende del tamaño y del diseño. Te lo confirmamos por WhatsApp." },
  { term: "Entrega", text: `Domicilio en ${site.areas.join(" y ")}.` },
];

export function getCake(slug: string): Cake | undefined {
  return cakes.find((cake) => cake.slug === slug);
}

/** Otras tortas para sugerir al final de una ficha. */
export function otherCakes(slug: string, limit = 3): Cake[] {
  return cakes.filter((cake) => cake.slug !== slug).slice(0, limit);
}
