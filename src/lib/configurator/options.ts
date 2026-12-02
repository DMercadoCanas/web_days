/**
 * Opciones del configurador 3D (/disena-tu-torta).
 *
 * Los `id` viajan en el enlace de cada diseño: si cambias uno, los enlaces que ya se compartieron
 * con ese valor vuelven a la opción por defecto. Los textos se pueden cambiar sin problema.
 * Más adelante saldrán del panel de la dueña (Payload), con la misma forma.
 * Los precios están aparte, en prices.ts.
 */

/** Un color que el cliente puede elegir para una decoración. */
export type Swatch = { id: string; label: string; color: string };

export const shapes = [
  { id: "corazon", label: "Corazón" },
  { id: "redonda", label: "Redonda" },
] as const;

/**
 * Tamaños y porciones DE EJEMPLO: hay que confirmarlos con el negocio.
 * `radius` y `height` son medidas de la escena 3D, no centímetros.
 */
export const sizes = [
  { id: "mini", label: "Mini", servings: "1 a 2 personas", radius: 0.6, height: 0.5 },
  { id: "pequena", label: "Pequeña", servings: "8 porciones", radius: 0.78, height: 0.58 },
  { id: "mediana", label: "Mediana", servings: "15 porciones", radius: 0.94, height: 0.64 },
  { id: "grande", label: "Grande", servings: "25 porciones", radius: 1.1, height: 0.7 },
] as const;

/** `color` solo pinta el punto junto al nombre. */
export const flavors = [
  { id: "brownie", label: "Brownie", color: "#5b3a29" },
  { id: "brownie-arequipe", label: "Brownie con arequipe", color: "#b9773d" },
  { id: "trufa", label: "Trufa de chocolate", color: "#3b2219" },
  { id: "fresas-crema", label: "Fresas con crema", color: "#e2465d" },
  { id: "zanahoria", label: "Zanahoria", color: "#e08a3c" },
  { id: "oreo", label: "Oreo", color: "#2c2a30" },
  { id: "milo", label: "Milo", color: "#8a5a3b" },
] as const;

export const frostings = [
  { id: "rosada", label: "Rosada", color: "#f2a6b8" },
  { id: "blanca", label: "Blanca", color: "#f7efe4" },
  { id: "lila", label: "Lila", color: "#c9afe9" },
  { id: "chocolate", label: "Chocolate", color: "#4a2a1f" },
] as const;

export const borders = [
  { id: "vintage", label: "Vintage", hint: "Conchitas de crema" },
  { id: "rosetones", label: "Rosetones", hint: "Rosetas de crema" },
  { id: "liso", label: "Sin borde", hint: "Cobertura lisa" },
] as const;

/**
 * Decoraciones. Las que tienen `colors` muestran sus colores al elegirlas; el primero es el
 * de por defecto. El color se nombra concordando con la decoración («margaritas rosadas»).
 */
export const decorations = [
  {
    id: "margaritas",
    label: "Margaritas",
    hint: "Flores naturales",
    colors: [
      { id: "fucsia", label: "Fucsia", color: "#de4f9a" },
      { id: "rosadas", label: "Rosadas", color: "#f39cc0" },
      { id: "blancas", label: "Blancas", color: "#fbf8f2" },
    ],
  },
  { id: "florecitas", label: "Florecitas", hint: "Blancas, entre las flores", colors: [] },
  { id: "fresas", label: "Fresas", hint: "Frescas, enteras", colors: [] },
  { id: "perlas", label: "Perlas", hint: "Doradas, en el borde", colors: [] },
  {
    id: "mariposas",
    label: "Mariposas",
    hint: "En el borde y los lados",
    colors: [
      { id: "rosadas", label: "Rosadas", color: "#f4b2c6" },
      { id: "lilas", label: "Lilas", color: "#bf9fe6" },
      { id: "doradas", label: "Doradas", color: "#d8b25a" },
    ],
  },
  { id: "brillo", label: "Brillo dorado", hint: "Escarcha sobre la torta", colors: [] },
  {
    id: "lazo",
    label: "Lazo",
    hint: "Cinta alrededor",
    colors: [
      { id: "rojo", label: "Rojo", color: "#c41e3a" },
      { id: "negro", label: "Negro", color: "#231d26" },
      { id: "lila", label: "Lila", color: "#8f6cc8" },
    ],
  },
  { id: "topper", label: "Topper dorado", hint: "«Happy Birthday»", colors: [] },
  { id: "vela", label: "Vela dorada", hint: "Para soplar", colors: [] },
] as const satisfies readonly { id: string; label: string; hint: string; colors: readonly Swatch[] }[];

export type ShapeId = (typeof shapes)[number]["id"];
export type SizeId = (typeof sizes)[number]["id"];
export type FlavorId = (typeof flavors)[number]["id"];
export type FrostingId = (typeof frostings)[number]["id"];
export type BorderId = (typeof borders)[number]["id"];
export type DecorationId = (typeof decorations)[number]["id"];
export type Decoration = (typeof decorations)[number];

/**
 * Decoraciones que van encima de la torta en piezas sueltas: en el paso «Decoración» se arrastran
 * para acomodarlas, y su lugar viaja en el enlace del diseño.
 */
export const movableDecorations = ["margaritas", "florecitas", "fresas", "topper", "vela"] as const satisfies readonly DecorationId[];
export type MovableId = (typeof movableDecorations)[number];

export function isMovable(id: DecorationId): id is MovableId {
  return (movableDecorations as readonly DecorationId[]).includes(id);
}

export const MESSAGE_MAX_LENGTH = 24;

/** Ideas que se pueden tocar para llenar el mensaje. */
export const messageIdeas = ["Feliz cumpleaños", "Te amo", "Felicidades", "Feliz día, mamá"];

/** Busca una opción por id; si no existe (un enlace viejo, por ejemplo), devuelve undefined. */
export function findOption<T extends { id: string }>(list: readonly T[], id: string | undefined): T | undefined {
  return list.find((option) => option.id === id);
}

export function getOption<T extends { id: string }>(list: readonly T[], id: T["id"]): T {
  const option = findOption(list, id);
  if (!option) throw new Error(`Opción desconocida: ${id}`);
  return option;
}
