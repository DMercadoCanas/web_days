/**
 * Contenido de la página de inicio.
 * Por ahora vive aquí (sin base de datos). Más adelante saldrá del panel de Payload,
 * con la misma forma de datos para que los componentes no cambien.
 */
import type { StaticImageData } from "next/image";
import brownieCake from "@/assets/img/brownie-cake.jpg";
import detallesConMensaje from "@/assets/img/detalles-con-mensaje.jpg";
import fresasConCrema from "@/assets/img/fresas-con-crema.jpg";
import miniCake from "@/assets/img/mini-cake.jpg";
import postresDeMesa from "@/assets/img/postres-de-mesa.jpg";
import tortaBrilloDorado from "@/assets/img/torta-brillo-dorado.jpg";
import tortaCorazonArequipe from "@/assets/img/torta-corazon-arequipe.jpg";
import tortasCorazonMariposas from "@/assets/img/tortas-corazon-mariposas.jpg";
import trufaChocolate from "@/assets/img/trufa-chocolate.jpg";
import { waMessages } from "./site";

export type Photo = { src: StaticImageData; alt: string };

export const navLinks = [
  { label: "Tortas", href: "/#tortas" },
  { label: "Mini cakes", href: "/#mini" },
  { label: "Postres de mesa", href: "/#mini" },
  { label: "Personaliza", href: "/#personaliza" },
  { label: "Contacto", href: "/#contacto" },
];

export const heroPhotos = {
  main: {
    src: tortaCorazonArequipe,
    alt: "Torta en forma de corazón, rosada y de estilo vintage, con perlas y topper dorado de cumpleaños",
  },
  accent: {
    src: tortasCorazonMariposas,
    alt: "Tortas en forma de corazón, blancas, con mariposas rosadas",
  },
} satisfies Record<string, Photo>;

export type FeaturedCake = {
  slug: string;
  name: string;
  tag: string;
  description: string;
  photo: Photo;
  /** Cómo se nombra la torta en el mensaje de WhatsApp. */
  orderAs: string;
};

export const featuredCakes: FeaturedCake[] = [
  {
    slug: "brownie-cake",
    name: "Brownie cake",
    tag: "La estrella",
    description: "Brownie húmedo y chocolatoso, coronado con flores naturales o con tu mensaje.",
    photo: { src: brownieCake, alt: "Torta de brownie con margaritas rosadas y topper dorado de cumpleaños" },
    orderAs: "la Brownie cake",
  },
  {
    slug: "brownie-con-arequipe",
    name: "Brownie con arequipe",
    tag: "Corazón vintage",
    description: "Capas de brownie y arequipe con decorado vintage, perlas y topper dorado.",
    photo: { src: tortaCorazonArequipe, alt: "Torta corazón rosada con perlas y topper dorado" },
    orderAs: "la torta de brownie con arequipe (corazón vintage)",
  },
  {
    slug: "trufa-de-chocolate",
    name: "Trufa de chocolate",
    tag: "Para chocolateros",
    description: "Chocolate intenso con cobertura de trufa, flores naturales y topper a tu gusto.",
    photo: { src: trufaChocolate, alt: "Torta de trufa de chocolate cubierta de margaritas fucsia" },
    orderAs: "la torta de trufa de chocolate",
  },
  {
    slug: "fresas-con-crema",
    name: "Fresas con crema",
    tag: "Para regalar",
    description: "Fresas frescas y crema batida, con lazo y caja lista para sorprender.",
    photo: { src: fresasConCrema, alt: "Torta de fresas con crema y lazo rojo junto a una caja de regalo" },
    orderAs: "la torta de fresas con crema",
  },
];

export const moreFlavors = ["zanahoria", "Oreo", "Milo"];

export const customizePhotos = {
  wide: {
    src: tortasCorazonMariposas,
    alt: "Dos tortas corazón blancas, una con mariposas y otra con calendario",
  },
  detail: { src: tortaBrilloDorado, alt: "Detalle de torta con brillo dorado y crema" },
} satisfies Record<string, Photo>;

export const customizeSteps = [
  {
    title: "Elige el sabor",
    text: "Brownie, brownie con arequipe, trufa de chocolate, fresas con crema, zanahoria, Oreo o Milo.",
  },
  {
    title: "Elige el diseño",
    text: "Corazón vintage, flores naturales, papel comestible con foto o toppers dorados.",
  },
  {
    title: "Agenda la entrega",
    text: "Escríbenos con la fecha y llevamos tu torta a Barranquilla o Soledad.",
  },
];

export type MiniItem = {
  name: string;
  text: string;
  photo: Photo;
  badge?: string;
  price?: string;
  cta?: { label: string; message: string };
};

export const minis: MiniItem[] = [
  {
    name: "Mini cakes",
    text: "Todo el sabor en tamaño individual.",
    price: "Desde $20.000",
    photo: { src: miniCake, alt: "Mini cake rosada con fresas" },
  },
  {
    name: "Postres de mesa",
    text: "Postres en vaso para cumpleaños y eventos.",
    cta: { label: "Cotiza tu mesa", message: waMessages.tableDesserts },
    photo: { src: postresDeMesa, alt: "Postres en vaso con crema" },
  },
  {
    name: "Detalles con mensaje",
    text: "Frases para sorprender a alguien especial.",
    badge: "Nuevo",
    photo: { src: detallesConMensaje, alt: "Detalles dulces con caritas y frases divertidas" },
  },
];

/** Comentarios reales de Instagram (sin nombres de usuario). */
export const testimonials = [
  "Las mejores tortas de la ciudad, me consta. Y además muy hermosas.",
  "Se ven bellas y saben mejor.",
  "Las tortas más deli del mundo, un placer en cada mordida.",
];

export const instagramGrid: StaticImageData[] = [
  tortaCorazonArequipe,
  trufaChocolate,
  tortasCorazonMariposas,
  fresasConCrema,
  tortaBrilloDorado,
  brownieCake,
];
