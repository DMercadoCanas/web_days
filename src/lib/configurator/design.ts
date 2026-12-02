/**
 * Un diseño de torta del configurador: qué eligió el cliente, cómo viaja en el enlace
 * (/disena-tu-torta#forma=corazon&…) y cómo se lee en el resumen y en WhatsApp.
 */
import {
  borders,
  decorations,
  findOption,
  flavors,
  frostings,
  getOption,
  isMovable,
  MESSAGE_MAX_LENGTH,
  movableDecorations,
  shapes,
  sizes,
  type BorderId,
  type DecorationId,
  type FlavorId,
  type FrostingId,
  type MovableId,
  type ShapeId,
  type SizeId,
  type Swatch,
} from "./options";
import { estimatePrice, formatPrice, prices } from "./prices";

export type Design = {
  shape: ShapeId;
  size: SizeId;
  flavor: FlavorId;
  frosting: FrostingId;
  border: BorderId;
  /** Decoraciones elegidas, en el orden de la lista de options.ts. */
  decorations: DecorationId[];
  /** Color elegido para cada decoración que tiene colores. Se recuerda aunque se quite la decoración. */
  colors: Partial<Record<DecorationId, string>>;
  /**
   * Dónde acomodó el cliente cada pieza de las decoraciones que se mueven (ver movableDecorations).
   * Las que no están aquí se acomodan solas.
   */
  spots: Partial<Record<MovableId, readonly Spot[]>>;
  message: string;
};

/**
 * Lugar de una pieza sobre la torta: [x, z] divididos por el radio de la torta, para que siga en
 * su sitio si cambia el tamaño. x va a la derecha y z hacia el frente.
 */
export type Spot = readonly [number, number];

export const DESIGN_PATH = "/disena-tu-torta";

/** Una torta redonda, blanca y lisa, sin decoración: el cliente la arma desde cero. */
export const defaultDesign: Design = {
  shape: "redonda",
  size: "pequena",
  flavor: "brownie-arequipe",
  frosting: "blanca",
  border: "liso",
  decorations: [],
  colors: {},
  spots: {},
  message: "",
};

/** Un diseño parcial (por ejemplo, el de una torta del catálogo) completado con los valores por defecto. */
export function presetDesign(preset: Partial<Design>): Design {
  return { ...defaultDesign, ...preset, decorations: sortDecorations(preset.decorations ?? defaultDesign.decorations) };
}

export function sortDecorations(ids: DecorationId[]): DecorationId[] {
  return decorations.map((decoration) => decoration.id).filter((id) => ids.includes(id));
}

/** El color con que se ve una decoración: el elegido o, si no hay, el primero de su lista. */
export function decorationColor(design: Design, id: DecorationId): Swatch | undefined {
  const { colors } = getOption(decorations, id);
  return findOption<Swatch>(colors, design.colors[id]) ?? colors[0];
}

/** ¿El cliente acomodó a mano alguna de las decoraciones que lleva? */
export function hasCustomSpots(design: Design): boolean {
  return movableDecorations.some((id) => design.decorations.includes(id) && (design.spots[id]?.length ?? 0) > 0);
}

/** Limpia el mensaje: sin espacios de sobra y con el largo máximo (contando emojis como uno). */
export function cleanMessage(message: string): string {
  return Array.from(message.replace(/\s+/g, " ").trimStart()).slice(0, MESSAGE_MAX_LENGTH).join("");
}

// ---------------------------------------------------------------------------------------------
// Enlace del diseño
// ---------------------------------------------------------------------------------------------

/**
 * Cada coordenada de una pieza acomodada a mano viaja como un solo carácter: 61 posiciones entre
 * -1,1 y 1,1 veces el radio (el 0, el centro, es exacto). Alcanza para ubicar las piezas a ojo y
 * deja el enlace corto.
 */
const SPOT_DIGITS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXY";
const SPOT_RANGE = 1.1;
/** Tope de piezas por decoración al leer un enlace, por si viene alterado. */
const MAX_PIECES = 40;

function encodeCoordinate(value: number): string {
  const steps = SPOT_DIGITS.length - 1;
  const clamped = Math.min(SPOT_RANGE, Math.max(-SPOT_RANGE, value));
  return SPOT_DIGITS[Math.round(((clamped + SPOT_RANGE) / (2 * SPOT_RANGE)) * steps)];
}

function decodeCoordinate(digit: string): number | null {
  const index = SPOT_DIGITS.indexOf(digit);
  return index < 0 ? null : (index / (SPOT_DIGITS.length - 1)) * 2 * SPOT_RANGE - SPOT_RANGE;
}

/**
 * forma=corazon&tamano=pequena&sabor=brownie&cobertura=rosada&borde=vintage&deco=perlas,margaritas.fucsia
 * &pos=margaritas.Ux3k&mensaje=Te%20amo
 *
 * `pos` solo aparece si el cliente acomodó piezas a mano: dos caracteres (x, z) por pieza.
 */
export function encodeDesign(design: Design): string {
  const deco = design.decorations.map((id) => {
    const color = decorationColor(design, id);
    return color ? `${id}.${color.id}` : id;
  });
  const parts = [
    `forma=${design.shape}`,
    `tamano=${design.size}`,
    `sabor=${design.flavor}`,
    `cobertura=${design.frosting}`,
    `borde=${design.border}`,
    `deco=${deco.join(",")}`,
  ];
  const pos = movableDecorations.flatMap((id) => {
    const spots = design.spots[id];
    if (!design.decorations.includes(id) || !spots || spots.length === 0) return [];
    return [`${id}.${spots.map(([x, z]) => encodeCoordinate(x) + encodeCoordinate(z)).join("")}`];
  });
  if (pos.length > 0) parts.push(`pos=${pos.join(",")}`);
  const message = design.message.trim();
  if (message) parts.push(`mensaje=${encodeURIComponent(message)}`);
  return parts.join("&");
}

/** Lee un diseño del hash de la URL. Lo que no se reconozca queda con el valor por defecto. */
export function decodeDesign(hash: string): Design | null {
  const raw = hash.replace(/^#/, "");
  if (!raw.includes("forma=")) return null;

  const params = new Map<string, string>();
  for (const pair of raw.split("&")) {
    const index = pair.indexOf("=");
    if (index > 0) params.set(pair.slice(0, index), safeDecode(pair.slice(index + 1)));
  }

  const decoIds: DecorationId[] = [];
  const colors: Design["colors"] = {};
  for (const item of (params.get("deco") ?? "").split(",")) {
    const [id, colorId] = item.split(".");
    const decoration = findOption(decorations, id);
    if (!decoration || decoIds.includes(decoration.id)) continue;
    decoIds.push(decoration.id);
    if (findOption<Swatch>(decoration.colors, colorId)) colors[decoration.id] = colorId;
  }

  return {
    shape: findOption(shapes, params.get("forma"))?.id ?? defaultDesign.shape,
    size: findOption(sizes, params.get("tamano"))?.id ?? defaultDesign.size,
    flavor: findOption(flavors, params.get("sabor"))?.id ?? defaultDesign.flavor,
    frosting: findOption(frostings, params.get("cobertura"))?.id ?? defaultDesign.frosting,
    border: findOption(borders, params.get("borde"))?.id ?? defaultDesign.border,
    decorations: sortDecorations(decoIds),
    colors,
    spots: decodeSpots(params.get("pos") ?? "", decoIds),
    message: cleanMessage(params.get("mensaje") ?? "").trim(),
  };
}

/** Lee `pos`. Solo cuenta las decoraciones que lleva la torta; lo que no se entienda se ignora. */
function decodeSpots(raw: string, decoIds: DecorationId[]): Design["spots"] {
  const spots: Design["spots"] = {};
  for (const item of raw.split(",")) {
    const [id, digits = ""] = item.split(".");
    const decoration = findOption(decorations, id);
    if (!decoration || !isMovable(decoration.id) || !decoIds.includes(decoration.id) || spots[decoration.id]) continue;
    const single = decoration.id === "topper" || decoration.id === "vela";
    const list: Spot[] = [];
    for (let i = 0; i + 1 < digits.length && list.length < (single ? 1 : MAX_PIECES); i += 2) {
      const x = decodeCoordinate(digits[i]);
      const z = decodeCoordinate(digits[i + 1]);
      if (x === null || z === null) break;
      list.push([x, z]);
    }
    if (list.length > 0) spots[decoration.id] = list;
  }
  return spots;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

/** Ruta del configurador con el diseño cargado, para enlazarlo desde el sitio. */
export function designPath(design: Design): string {
  return `${DESIGN_PATH}#${encodeDesign(design)}`;
}

// ---------------------------------------------------------------------------------------------
// Resumen
// ---------------------------------------------------------------------------------------------

export type SummaryRow = { term: string; text: string };

export function describeDesign(design: Design): SummaryRow[] {
  const size = getOption(sizes, design.size);
  const border = getOption(borders, design.border);
  const decorationNames = design.decorations.map((id) => {
    const color = decorationColor(design, id);
    const { label, hint } = getOption(decorations, id);
    if (color) return `${label} ${color.label.toLowerCase()}`;
    return id === "topper" ? `${label} ${hint}` : label;
  });

  return [
    { term: "Forma", text: getOption(shapes, design.shape).label },
    { term: "Tamaño", text: `${size.label} (${size.servings})` },
    { term: "Sabor", text: getOption(flavors, design.flavor).label },
    {
      term: "Cobertura",
      text: `${getOption(frostings, design.frosting).label}, ${
        border.id === "liso" ? "sin borde" : `borde ${border.label.toLowerCase()}`
      }`,
    },
    {
      term: "Decoración",
      text:
        decorationNames.length === 0
          ? "Sin decoración"
          : `${decorationNames.join(", ")}${hasCustomSpots(design) ? " (ubicación personalizada)" : ""}`,
    },
    { term: "Mensaje", text: design.message ? `«${design.message}»` : "Sin mensaje" },
  ];
}

/** Mensaje prellenado de WhatsApp con el pedido. `link` es la URL completa del diseño. */
export function designWhatsAppMessage(design: Design, link: string | null): string {
  const price = `Precio estimado: ${formatPrice(estimatePrice(design))}${prices.sample ? " (precio de ejemplo)" : ""}`;
  return [
    "¡Hola Day’s Cakes! 💜 Diseñé esta torta en su página:",
    "",
    ...describeDesign(design).map(({ term, text }) => `• ${term}: ${text}`),
    "",
    price,
    ...(link ? [`Mírala en 3D: ${link}`] : []),
    "",
    "Fecha de entrega:",
    "Entrega en (Barranquilla o Soledad):",
  ].join("\n");
}
