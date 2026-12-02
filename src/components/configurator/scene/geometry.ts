/**
 * Geometría de la torta en planta: contorno (redondo o corazón), puntos a lo largo del borde y
 * dónde va cada decoración sobre la torta. Todo es determinista: el mismo diseño se ve igual
 * en cualquier pantalla, también cuando la pastelería abre el enlace.
 *
 * Coordenadas en planta: x hacia la derecha, z hacia la cámara (el frente de la torta).
 */
import { Vector2 } from "three";
import type { ShapeId } from "@/lib/configurator/options";

export type Outline = {
  /** Contorno cerrado, en sentido antihorario visto desde arriba, con puntos equiespaciados. */
  points: Vector2[];
  /** Normal hacia afuera en cada punto. */
  normals: Vector2[];
  length: number;
  area: number;
};

export type EdgeSample = {
  x: number;
  z: number;
  /** Normal hacia afuera. */
  nx: number;
  nz: number;
  /** Posición a lo largo del contorno, de 0 a 1. */
  t: number;
};

const OUTLINE_POINTS = 192;

export function makeOutline(shape: ShapeId, radius: number): Outline {
  const raw = shape === "corazon" ? heartPoints(radius) : circlePoints(radius);
  return withNormals(resample(raw, OUTLINE_POINTS));
}

function circlePoints(radius: number): Vector2[] {
  return Array.from({ length: OUTLINE_POINTS }, (_, i) => {
    const angle = (i / OUTLINE_POINTS) * Math.PI * 2;
    return new Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius);
  });
}

/**
 * Cuánto se redondean la punta y la hendidura del corazón, en unidades de la escena. Es igual en
 * todos los tamaños (como la crema) y mayor que cualquier borde hacia adentro que se dibuje
 * (perlas, rosetas, bisel), para que esos contornos no se crucen en la punta.
 */
const HEART_ROUNDING = 0.13;

/** Corazón con la punta hacia la cámara, con la punta y la hendidura redondeadas. */
function heartPoints(radius: number): Vector2[] {
  const width = radius * 2.16;
  const raw = Array.from({ length: 720 }, (_, i) => {
    const t = (i / 720) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    // La punta del corazón (y negativo) queda hacia la cámara (z positivo).
    return new Vector2((x * width) / 32, (-y * width) / 32);
  });

  // Suavizar puntos equiespaciados redondea las esquinas con un radio parejo.
  const samples = 360;
  let points = resample(raw, samples);
  const spacing = perimeter(points) / samples;
  const passes = Math.min(400, Math.round(2 * (HEART_ROUNDING / spacing) ** 2));
  for (let pass = 0; pass < passes; pass++) points = smooth(points, 0.5);

  // Centrado en su caja y con un ancho un poco mayor que el diámetro de la redonda.
  const box = bounds(points);
  const scale = width / (box.maxX - box.minX);
  const cx = (box.minX + box.maxX) / 2;
  const cz = (box.minZ + box.maxZ) / 2;
  return points.map((p) => new Vector2((p.x - cx) * scale, (p.y - cz) * scale));
}

function smooth(points: Vector2[], amount: number): Vector2[] {
  const n = points.length;
  return points.map((p, i) => {
    const prev = points[(i - 1 + n) % n];
    const next = points[(i + 1) % n];
    return new Vector2(
      p.x + amount * ((prev.x + next.x) / 2 - p.x),
      p.y + amount * ((prev.y + next.y) / 2 - p.y),
    );
  });
}

function bounds(points: Vector2[]) {
  return points.reduce(
    (box, p) => ({
      minX: Math.min(box.minX, p.x),
      maxX: Math.max(box.maxX, p.x),
      minZ: Math.min(box.minZ, p.y),
      maxZ: Math.max(box.maxZ, p.y),
    }),
    { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity },
  );
}

function perimeter(points: Vector2[]): number {
  let length = 0;
  for (let i = 0; i < points.length; i++) length += points[i].distanceTo(points[(i + 1) % points.length]);
  return length;
}

function signedArea(points: Vector2[]): number {
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area / 2;
}

/** Reparte `count` puntos a la misma distancia a lo largo del contorno cerrado. */
function resample(points: Vector2[], count: number): Vector2[] {
  const n = points.length;
  const cumulative = [0];
  for (let i = 1; i <= n; i++) cumulative.push(cumulative[i - 1] + points[i - 1].distanceTo(points[i % n]));
  const total = cumulative[n];

  const result: Vector2[] = [];
  let segment = 0;
  for (let i = 0; i < count; i++) {
    const target = (i / count) * total;
    while (cumulative[segment + 1] < target) segment++;
    const span = cumulative[segment + 1] - cumulative[segment] || 1;
    const f = (target - cumulative[segment]) / span;
    result.push(points[segment].clone().lerp(points[(segment + 1) % n], f));
  }
  return result;
}

function withNormals(points: Vector2[]): Outline {
  // Sentido antihorario visto desde arriba (x a la derecha, z hacia la cámara).
  if (signedArea(points) < 0) points.reverse();
  const n = points.length;
  const normals = points.map((_, i) => {
    const tangent = points[(i + 1) % n].clone().sub(points[(i - 1 + n) % n]);
    return new Vector2(tangent.y, -tangent.x).normalize();
  });
  return { points, normals, length: perimeter(points), area: Math.abs(signedArea(points)) };
}

/** Contorno desplazado `distance` hacia afuera (negativo: hacia adentro). */
export function offsetPoints(outline: Outline, distance: number): Vector2[] {
  return outline.points.map((p, i) => p.clone().addScaledVector(outline.normals[i], distance));
}

/** Puntos a lo largo del borde cada `spacing` (aprox.), desplazados `offset` hacia afuera. */
export function sampleEdge(outline: Outline, spacing: number, offset = 0, phase = 0): EdgeSample[] {
  const count = Math.max(8, Math.round(outline.length / spacing));
  const n = outline.points.length;
  return Array.from({ length: count }, (_, i) => {
    const t = (i + phase) / count;
    const exact = t * n;
    const index = Math.floor(exact) % n;
    const next = (index + 1) % n;
    const f = exact - Math.floor(exact);
    const p = outline.points[index].clone().lerp(outline.points[next], f);
    const normal = outline.normals[index].clone().lerp(outline.normals[next], f).normalize();
    return { x: p.x + normal.x * offset, z: p.y + normal.y * offset, nx: normal.x, nz: normal.y, t };
  });
}

/** El punto del borde más cercano a una dirección (por ejemplo, el frente: 0, 1). */
export function edgeToward(outline: Outline, dx: number, dz: number): EdgeSample {
  let best = 0;
  let bestDot = -Infinity;
  outline.points.forEach((p, i) => {
    const dot = p.x * dx + p.y * dz;
    if (dot > bestDot) {
      bestDot = dot;
      best = i;
    }
  });
  const p = outline.points[best];
  const normal = outline.normals[best];
  return { x: p.x, z: p.y, nx: normal.x, nz: normal.y, t: best / outline.points.length };
}

export function contains(points: Vector2[], x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i];
    const b = points[j];
    if (a.y > z !== b.y > z && x < ((b.x - a.x) * (z - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

export function distanceToEdge(points: Vector2[], x: number, z: number): number {
  let min = Infinity;
  const p = new Vector2(x, z);
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const ab = b.clone().sub(a);
    const t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq()));
    min = Math.min(min, a.clone().addScaledVector(ab, t).distanceTo(p));
  }
  return min;
}

/** Radio del círculo que contiene el contorno, para la base y el encuadre. */
export function outlineExtent(outline: Outline): number {
  return outline.points.reduce((max, p) => Math.max(max, p.length()), 0);
}

// ---------------------------------------------------------------------------------------------
// Azar con semilla: mismas decoraciones en el mismo lugar cada vez
// ---------------------------------------------------------------------------------------------

export function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------------------------
// Qué va dónde sobre la torta
// ---------------------------------------------------------------------------------------------

/** El topper y la vela crecen con la torta, pero no pasan de 1,1×. */
export function pieceScale(radius: number): number {
  return Math.min(1.1, radius / 0.94);
}

/** Medidas del topper sin escalar: decorations.tsx lo dibuja y planTop no pone nada sobre sus palitos. */
export const TOPPER = { width: 0.72, height: 0.36, lift: 0.13, stickX: 0.16 } as const;

export type TopItem = {
  x: number;
  z: number;
  /** Giro sobre su eje vertical. */
  spin: number;
  /** Inclinación (radianes) y hacia dónde se inclina. */
  tilt: number;
  tiltDirection: number;
  scale: number;
  /** Altura extra, para que las fresas se vean amontonadas. */
  lift: number;
};

export type TopPlan = {
  flowers: TopItem[];
  berries: TopItem[];
  sprigs: TopItem[];
  topper: { x: number; z: number } | null;
  candle: { x: number; z: number } | null;
  message: { x: number; z: number; width: number } | null;
};

type TopRequest = {
  shape: ShapeId;
  radius: number;
  hasBorder: boolean;
  hasMessage: boolean;
  hasTopper: boolean;
  hasCandle: boolean;
  flowers: boolean;
  berries: boolean;
  sprigs: boolean;
};

export function planTop(outline: Outline, request: TopRequest): TopPlan {
  const { radius: r, shape } = request;
  const heart = shape === "corazon";

  const message = request.hasMessage
    ? { x: 0, z: (heart ? 0.06 : 0.2) * r, width: (heart ? 1.12 : 1.3) * r }
    : null;
  const topper = request.hasTopper ? { x: 0, z: (heart ? -0.34 : -0.42) * r } : null;
  const candle = request.hasCandle
    ? topper
      ? { x: (heart ? 0.5 : 0.46) * r, z: (heart ? -0.3 : -0.2) * r }
      : { x: 0, z: (heart ? -0.22 : -0.12) * r }
    : null;

  const margin = request.hasBorder ? 0.16 : 0.11;
  const keepOut = (x: number, z: number, clearance: number) => {
    if (!contains(outline.points, x, z) || distanceToEdge(outline.points, x, z) < margin) return true;
    if (message && Math.abs(x - message.x) < message.width / 2 + clearance && Math.abs(z - message.z) < message.width / 8 + clearance)
      return true;
    if (topper && Math.abs(z - topper.z) < 0.05 + clearance * 0.5 && Math.abs(Math.abs(x) - TOPPER.stickX * pieceScale(r)) < 0.05 + clearance * 0.5)
      return true;
    if (candle && Math.hypot(x - candle.x, z - candle.z) < 0.06 + clearance) return true;
    return false;
  };

  // Con mensaje, las flores y frutas van atrás; sin mensaje, se amontonan al centro.
  const focus = message ? { x: 0, z: -0.45 * r } : { x: 0, z: -0.05 * r };
  const order = (x: number, z: number) => Math.hypot(x - focus.x, (z - focus.z) * (message ? 1.6 : 1));

  const bigKinds = [request.flowers && "flowers", request.berries && "berries"].filter(Boolean) as ("flowers" | "berries")[];
  const flowers: TopItem[] = [];
  const berries: TopItem[] = [];

  if (bigKinds.length > 0) {
    const rand = random(7);
    const candidates = grid(outline, 0.19, rand).filter((p) => !keepOut(p.x, p.z, 0.05));
    candidates.sort((a, b) => order(a.x, a.z) - order(b.x, b.z));
    const count = Math.min(candidates.length, Math.round((message ? 0.6 : 1) * (3 + 3.4 * outline.area)));
    candidates.slice(0, count).forEach((p, i) => {
      const item = topItem(p.x, p.z, rand);
      if (bigKinds[i % bigKinds.length] === "flowers") flowers.push(item);
      else berries.push({ ...item, lift: rand() * 0.035, tilt: 0.15 + rand() * 0.45 });
    });
  }

  const sprigs: TopItem[] = [];
  if (request.sprigs) {
    const rand = random(31);
    const big = [...flowers, ...berries];
    const candidates = grid(outline, 0.12, rand).filter(
      (p) => !keepOut(p.x, p.z, 0.02) && big.every((item) => Math.hypot(item.x - p.x, item.z - p.z) > 0.12),
    );
    candidates.sort((a, b) => order(a.x, a.z) - order(b.x, b.z));
    const count = Math.round((big.length > 0 ? 0.55 : 1) * (4 + 3 * outline.area));
    candidates.slice(0, count).forEach((p) => sprigs.push(topItem(p.x, p.z, rand)));
  }

  return { flowers, berries, sprigs, topper, candle, message };
}

function topItem(x: number, z: number, rand: () => number): TopItem {
  return {
    x,
    z,
    spin: rand() * Math.PI * 2,
    tilt: rand() * 0.35,
    tiltDirection: rand() * Math.PI * 2,
    scale: 0.88 + rand() * 0.24,
    lift: 0,
  };
}

/** Puntos en una malla hexagonal con un poco de desorden, dentro del contorno. */
function grid(outline: Outline, spacing: number, rand: () => number): { x: number; z: number }[] {
  const extent = outlineExtent(outline);
  const rowHeight = spacing * 0.866;
  const points: { x: number; z: number }[] = [];
  for (let row = 0, z = -extent; z <= extent; row++, z += rowHeight) {
    for (let x = -extent + (row % 2) * (spacing / 2); x <= extent; x += spacing) {
      const jx = x + (rand() - 0.5) * spacing * 0.35;
      const jz = z + (rand() - 0.5) * spacing * 0.35;
      if (contains(outline.points, jx, jz)) points.push({ x: jx, z: jz });
    }
  }
  return points;
}
