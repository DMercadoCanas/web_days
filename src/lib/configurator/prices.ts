/**
 * Precios del configurador, en pesos colombianos.
 *
 * ⚠️ Son DE EJEMPLO, igual que las porciones de options.ts. Cuando el negocio confirme los
 * reales, cámbialos aquí y pon `sample: false`: mientras sea `true`, la página y el mensaje de
 * WhatsApp avisan que el precio es de ejemplo.
 */
import type { Design } from "./design";
import { decorations, flavors, getOption, sizes, type DecorationId, type FlavorId, type SizeId } from "./options";

export const prices = {
  sample: true,
  /** Precio base de cada tamaño. El de mini sale de «Mini cakes desde $20.000». */
  sizes: { mini: 20000, pequena: 65000, mediana: 95000, grande: 135000 } satisfies Record<SizeId, number>,
  /** Lo que suma cada sabor al precio base. */
  flavors: {
    brownie: 0,
    "brownie-arequipe": 5000,
    trufa: 5000,
    "fresas-crema": 8000,
    zanahoria: 0,
    oreo: 5000,
    milo: 5000,
  } satisfies Record<FlavorId, number>,
  /** Lo que suma cada decoración. */
  decorations: {
    margaritas: 15000,
    florecitas: 8000,
    fresas: 12000,
    perlas: 5000,
    mariposas: 10000,
    brillo: 8000,
    lazo: 4000,
    topper: 10000,
    vela: 3000,
  } satisfies Record<DecorationId, number>,
};

export type PriceLine = { label: string; amount: number };

/** De dónde sale el precio: el tamaño, lo que suma el sabor y cada decoración. */
export function priceBreakdown(design: Design): PriceLine[] {
  const size = getOption(sizes, design.size);
  return [
    { label: `Torta ${size.label.toLowerCase()} (${size.servings})`, amount: prices.sizes[design.size] },
    { label: `Sabor: ${getOption(flavors, design.flavor).label}`, amount: prices.flavors[design.flavor] },
    ...design.decorations.map((id) => ({ label: getOption(decorations, id).label, amount: prices.decorations[id] })),
  ];
}

/** Precio estimado del diseño. El final lo confirma el negocio por WhatsApp. */
export function estimatePrice(design: Design): number {
  return priceBreakdown(design).reduce((total, line) => total + line.amount, 0);
}

/**
 * $95.000. Se arma a mano (y no con Intl) para que el servidor y el navegador escriban
 * exactamente lo mismo.
 */
export function formatPrice(value: number): string {
  return `$${Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}
