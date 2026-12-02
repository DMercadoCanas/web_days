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
  MESSAGE_MAX_LENGTH,
  shapes,
  sizes,
  type BorderId,
  type DecorationId,
  type FlavorId,
  type FrostingId,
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
  message: string;
};

export const DESIGN_PATH = "/disena-tu-torta";

/** El corazón vintage rosado, la torta que más se ve en el Instagram. */
export const defaultDesign: Design = {
  shape: "corazon",
  size: "pequena",
  flavor: "brownie-arequipe",
  frosting: "rosada",
  border: "vintage",
  decorations: ["perlas", "topper"],
  colors: {},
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

/** Limpia el mensaje: sin espacios de sobra y con el largo máximo (contando emojis como uno). */
export function cleanMessage(message: string): string {
  return Array.from(message.replace(/\s+/g, " ").trimStart()).slice(0, MESSAGE_MAX_LENGTH).join("");
}

// ---------------------------------------------------------------------------------------------
// Enlace del diseño
// ---------------------------------------------------------------------------------------------

/** forma=corazon&tamano=pequena&sabor=brownie&cobertura=rosada&borde=vintage&deco=perlas,margaritas.fucsia&mensaje=Te%20amo */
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
    message: cleanMessage(params.get("mensaje") ?? "").trim(),
  };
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
    { term: "Decoración", text: decorationNames.length > 0 ? decorationNames.join(", ") : "Sin decoración" },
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
