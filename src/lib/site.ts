/**
 * Datos del negocio y enlaces de contacto.
 * Cuando conectemos el panel (Payload CMS), estos valores saldrán de ahí.
 */
export const site = {
  name: "Day’s Cakes & Brunch",
  tagline: "Sonríe, hoy voy a endulzar tu día",
  description:
    "Tortas personalizadas, brownie cake, mini cakes y postres de mesa hechos a mano en Barranquilla. Domicilios a Barranquilla y Soledad. Pedidos por WhatsApp.",
  areas: ["Barranquilla", "Soledad"],
  whatsapp: {
    number: "573043874721",
    display: "304 387 4721",
    international: "+57 304 387 4721",
  },
  instagram: {
    handle: "@days__cakesbq",
    url: "https://www.instagram.com/days__cakesbq/",
  },
  tiktok: {
    handle: "@dayaeaguirre1",
    url: "https://www.tiktok.com/@dayaeaguirre1",
  },
} as const;

/** URL pública del sitio. Netlify define `URL` al compilar; en local se usa localhost. */
const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.URL;
export const siteUrl = (configuredUrl || "http://localhost:3000").replace(/\/+$/, "");
export const hasPublicUrl = Boolean(configuredUrl);

/** Mensajes que llegan prellenados al WhatsApp del negocio. */
export const waMessages = {
  general: "¡Hola Day’s Cakes! 💜 Quiero hacer un pedido.",
  flavors: "¡Hola Day’s Cakes! ¿Qué otros sabores de torta tienen disponibles?",
  quote: [
    "¡Hola Day’s Cakes! Quiero cotizar una torta personalizada.",
    "",
    "Sabor:",
    "Diseño:",
    "Fecha de entrega:",
    "Entrega en (Barranquilla o Soledad):",
  ].join("\n"),
  tableDesserts: "¡Hola Day’s Cakes! Quiero cotizar postres de mesa para un evento.",
  cake: (cake: string) =>
    `¡Hola Day’s Cakes! Me interesa ${cake}. ¿Me cuentas tamaños, precios y fechas disponibles?`,
};

export function whatsappUrl(message: string = waMessages.general): string {
  return `https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(message)}`;
}

/** Atributos para todo enlace que sale del sitio. */
export const external = { target: "_blank", rel: "noopener noreferrer" } as const;
