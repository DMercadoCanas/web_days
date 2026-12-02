/**
 * Geometría de la torta en planta: contorno (redondo o corazón), puntos a lo largo del borde y
 * dónde va cada decoración sobre la torta. Todo es determinista: el mismo diseño se ve igual
 * en cualquier pantalla, también cuando la pastelería abre el enlace.
 *
 * Coordenadas en planta: x hacia la derecha, z hacia la cámara (el frente de la torta).
 */
import { Vector2 } from "three";
import { movableDecorations, type BorderId, type MovableId, type ShapeId } from "@/lib/configurator/options";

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
  /** Piezas sueltas de cada decoración que se mueve; el topper y la vela tienen una o ninguna. */
  pieces: Record<MovableId, TopItem[]>;
  message: { x: number; z: number; width: number } | null;
};

type TopRequest = {
  shape: ShapeId;
  radius: number;
  border: BorderId;
  hasMessage: boolean;
  /** Decoraciones sueltas que lleva la torta. */
  decorations: readonly MovableId[];
  /** Dónde dejó el cliente las piezas de cada decoración, en unidades de la escena. */
  placed: Partial<Record<MovableId, readonly { x: number; z: number }[]>>;
};

/** Piezas que no se dejan empujar por las demás al acomodar. */
export const isHeavy = (id: MovableId) => id === "topper" || id === "vela";

export function planTop(outline: Outline, request: TopRequest): TopPlan {
  const { radius: r, shape, border, placed } = request;
  const heart = shape === "corazon";
  const has = (id: MovableId) => request.decorations.includes(id);
  const pieces = Object.fromEntries(movableDecorations.map((id) => [id, [] as TopItem[]])) as TopPlan["pieces"];

  const message = request.hasMessage
    ? { x: 0, z: (heart ? 0.06 : 0.2) * r, width: (heart ? 1.12 : 1.3) * r }
    : null;

  // 1. Lo que acomodó el cliente va donde lo dejó: solo se corre si ya no cabe (otra forma o tamaño).
  const bodies: (Body & { id: MovableId; index: number })[] = [];
  for (const id of movableDecorations) {
    const spots = has(id) ? placed[id] : undefined;
    if (!spots) continue;
    (isHeavy(id) ? spots.slice(0, 1) : spots).forEach((spot, index) => {
      const item = { ...variation(id, index), x: spot.x, z: spot.z };
      pieces[id].push(item);
      bodies.push({ id, index, x: item.x, z: item.z, circles: footprint(id, item.scale, r), rank: isHeavy(id) ? 3 : 2 });
    });
  }
  settle(bodies, outline, edgeGap(border));

  // Lo que se acomoda solo no pisa lo que ya está puesto.
  const obstacles = bodies.flatMap(placedCircles);
  const isFree = (body: Body) =>
    placedCircles(body).every((c) => obstacles.every((o) => Math.hypot(c.x - o.x, c.z - o.z) >= (c.r + o.r) * SPACING));

  // 2. Topper atrás y vela a un lado; si el cliente dejó algo justo ahí, van al lugar libre más cercano.
  const autoSpot = (id: "topper" | "vela", x: number, z: number) => {
    const item = { ...variation(id, 0), ...findFree(outline, edgeGap(border), { x, z, circles: footprint(id, 1, r), rank: 3 }, isFree) };
    pieces[id].push(item);
    obstacles.push(...placedCircles({ x: item.x, z: item.z, circles: footprint(id, 1, r), rank: 3 }));
  };
  if (has("topper") && !placed.topper) autoSpot("topper", 0, (heart ? -0.34 : -0.42) * r);
  if (has("vela") && !placed.vela) {
    if (has("topper")) autoSpot("vela", (heart ? 0.5 : 0.46) * r, (heart ? -0.3 : -0.2) * r);
    else autoSpot("vela", 0, (heart ? -0.22 : -0.12) * r);
  }

  const margin = border === "liso" ? 0.11 : 0.16;
  const keepOut = (x: number, z: number, clearance: number) => {
    if (!contains(outline.points, x, z) || distanceToEdge(outline.points, x, z) < margin) return true;
    if (message && Math.abs(x - message.x) < message.width / 2 + clearance && Math.abs(z - message.z) < message.width / 8 + clearance)
      return true;
    return obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + clearance + 0.02);
  };

  // Con mensaje, las flores y frutas van atrás; sin mensaje, se amontonan al centro.
  const focus = message ? { x: 0, z: -0.45 * r } : { x: 0, z: -0.05 * r };
  const order = (x: number, z: number) => Math.hypot(x - focus.x, (z - focus.z) * (message ? 1.6 : 1));

  // 3. Margaritas y fresas, turnándose en una malla; cada una se lleva su parte aunque la otra la haya
  // acomodado el cliente.
  const bigKinds = (["margaritas", "fresas"] as const).filter(has);
  const autoBig = bigKinds.filter((id) => !placed[id]);
  if (autoBig.length > 0) {
    const rand = random(7);
    const candidates = grid(outline, 0.19, rand).filter((p) => !keepOut(p.x, p.z, 0.05));
    candidates.sort((a, b) => order(a.x, a.z) - order(b.x, b.z));
    const total = Math.round((message ? 0.6 : 1) * (3 + 3.4 * outline.area));
    const share = (id: (typeof bigKinds)[number]) => {
      const k = bigKinds.indexOf(id);
      return Math.floor((total - k + bigKinds.length - 1) / bigKinds.length);
    };
    let turn = 0;
    for (const p of candidates) {
      const open = autoBig.filter((id) => pieces[id].length < share(id));
      if (open.length === 0) break;
      const id = open[turn++ % open.length];
      pieces[id].push({ ...variation(id, pieces[id].length), x: p.x, z: p.z });
    }
  }

  // 4. Florecitas en los huecos.
  if (has("florecitas") && !placed.florecitas) {
    const rand = random(31);
    const big = [...pieces.margaritas, ...pieces.fresas];
    const candidates = grid(outline, 0.12, rand).filter(
      (p) => !keepOut(p.x, p.z, 0.02) && big.every((item) => Math.hypot(item.x - p.x, item.z - p.z) > 0.12),
    );
    candidates.sort((a, b) => order(a.x, a.z) - order(b.x, b.z));
    const count = Math.round((big.length > 0 ? 0.55 : 1) * (4 + 3 * outline.area));
    candidates.slice(0, count).forEach((p, index) => {
      pieces.florecitas.push({ ...variation("florecitas", index), x: p.x, z: p.z });
    });
  }

  // 5. Al final, nada se pisa ni se sale: así, al mover una pieza, las demás no se reacomodan.
  // Las que se acomodaron solas ceden ante las que puso el cliente.
  const all = movableDecorations.flatMap((id) =>
    pieces[id].map((item, index) => {
      const own = bodies.find((body) => body.id === id && body.index === index);
      return { id, index, x: own?.x ?? item.x, z: own?.z ?? item.z, circles: footprint(id, item.scale, r), rank: own?.rank ?? (isHeavy(id) ? 3 : 1) };
    }),
  );
  settle(all, outline, edgeGap(border));
  for (const body of all) Object.assign(pieces[body.id][body.index], { x: body.x, z: body.z });

  return { pieces, message };
}

/**
 * Giro, inclinación y tamaño de cada pieza. Dependen solo de qué pieza es (decoración y número),
 * así no cambian cuando el cliente la mueve ni cuando la torta se acomoda sola.
 */
export function variation(id: MovableId, index: number): Omit<TopItem, "x" | "z"> {
  if (isHeavy(id)) return { spin: 0, tilt: 0, tiltDirection: 0, scale: 1, lift: 0 };
  const rand = random(hashString(id) + index * 7919);
  const item = {
    spin: rand() * Math.PI * 2,
    tilt: rand() * 0.35,
    tiltDirection: rand() * Math.PI * 2,
    scale: 0.88 + rand() * 0.24,
    lift: 0,
  };
  // Las fresas van más inclinadas y a distintas alturas, como amontonadas.
  return id === "fresas" ? { ...item, tilt: 0.15 + rand() * 0.45, lift: rand() * 0.035 } : item;
}

function hashString(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 31) + text.charCodeAt(i)) >>> 0;
  return hash;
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

// ---------------------------------------------------------------------------------------------
// Piezas que se empujan: lo que ocupa cada una y cómo se separan
// ---------------------------------------------------------------------------------------------

/** Un círculo que ocupa una pieza sobre la torta, relativo al centro de la pieza. */
export type Footprint = { dx: number; dz: number; r: number };

/**
 * Una pieza mientras se acomoda. Entre dos que se pisan se corre la de menor `rank`; si tienen el
 * mismo, las dos. 1: flores y fresas que se acomodaron solas; 2: las que puso el cliente y la que
 * se está arrastrando; 3: topper y vela, que no se dejan empujar.
 */
export type Body = { x: number; z: number; circles: Footprint[]; rank: number };

/** Cuánto pueden encimarse dos piezas: un poco, como en una torta de verdad. */
const SPACING = 0.85;

const FOOTPRINT_RADIUS = { margaritas: 0.085, florecitas: 0.045, fresas: 0.06 } as const;

/** Lo que ocupa una pieza sobre la torta. Del topper cuentan solo los palitos: la placa va en el aire. */
export function footprint(id: MovableId, scale: number, radius: number): Footprint[] {
  const piece = pieceScale(radius);
  if (id === "topper") return [-1, 1].map((side) => ({ dx: side * TOPPER.stickX * piece, dz: 0, r: 0.03 }));
  if (id === "vela") return [{ dx: 0, dz: 0, r: 0.035 * piece }];
  return [{ dx: 0, dz: 0, r: FOOTPRINT_RADIUS[id] * scale }];
}

function placedCircles(body: Body): { x: number; z: number; r: number }[] {
  return body.circles.map((c) => ({ x: body.x + c.dx, z: body.z + c.dz, r: c.r }));
}

/** Cuánto se apartan del borde las piezas acomodadas a mano, para no pisar la crema del borde. */
export function edgeGap(border: BorderId): number {
  if (border === "rosetones") return 0.08;
  if (border === "vintage") return 0.06;
  return 0.025;
}

/** Corre una pieza hacia adentro hasta que todos sus círculos quedan a `gap` del borde. */
export function keepInside(outline: Outline, body: Pick<Body, "x" | "z" | "circles">, gap: number) {
  const { points, normals } = outline;
  for (let pass = 0; pass < 4; pass++) {
    let worst = 0;
    let pushX = 0;
    let pushZ = 0;
    for (const circle of body.circles) {
      const px = body.x + circle.dx;
      const pz = body.z + circle.dz;
      let nearest = 0;
      let nearestDistance = Infinity;
      for (let i = 0; i < points.length; i++) {
        const distance = (points[i].x - px) ** 2 + (points[i].y - pz) ** 2;
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = i;
        }
      }
      const point = points[nearest];
      const normal = normals[nearest];
      // Positivo: el círculo se sale del margen.
      const excess = (px - point.x) * normal.x + (pz - point.y) * normal.y + gap + circle.r;
      if (excess > worst) {
        worst = excess;
        pushX = -normal.x * excess;
        pushZ = -normal.y * excess;
      }
    }
    if (worst <= 1e-5) return;
    body.x += pushX;
    body.z += pushZ;
  }
  // En la hendidura del corazón puede quedar afuera: se acerca al centro hasta entrar.
  for (let tries = 0; tries < 20 && !contains(points, body.x, body.z); tries++) {
    body.x *= 0.9;
    body.z *= 0.9;
  }
}

/** Separa las piezas que se pisan, sin sacarlas de la torta. Cambia las piezas que recibe. */
export function settle(bodies: Body[], outline: Outline, gap: number, rounds = 10) {
  for (const body of bodies) keepInside(outline, body, gap);
  for (let round = 0; round < rounds; round++) {
    let moved = false;
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        let depth = 0;
        let nx = 0;
        let nz = 0;
        for (const ca of a.circles) {
          for (const cb of b.circles) {
            const dx = b.x + cb.dx - (a.x + ca.dx);
            const dz = b.z + cb.dz - (a.z + ca.dz);
            const distance = Math.hypot(dx, dz);
            const overlap = (ca.r + cb.r) * SPACING - distance;
            if (overlap <= depth) continue;
            depth = overlap;
            // Justo encima: se separan en una dirección fija, para que siempre quede igual.
            const angle = distance > 1e-6 ? Math.atan2(dz, dx) : (i * 2.4 + j * 1.3) % (Math.PI * 2);
            nx = Math.cos(angle);
            nz = Math.sin(angle);
          }
        }
        if (depth <= 1e-4) continue;
        const [wa, wb] = a.rank === b.rank ? [0.5, 0.5] : a.rank > b.rank ? [0, 1] : [1, 0];
        a.x -= nx * depth * wa;
        a.z -= nz * depth * wa;
        b.x += nx * depth * wb;
        b.z += nz * depth * wb;
        moved = true;
      }
    }
    for (const body of bodies) keepInside(outline, body, gap);
    if (!moved) return;
  }
}

/** El lugar libre más cercano a `body`, en espiral alrededor de donde iba. */
function findFree(outline: Outline, gap: number, body: Body, isFree: (body: Body) => boolean): { x: number; z: number } {
  const start = { x: body.x, z: body.z };
  for (let k = 0; k < 120; k++) {
    const angle = k * 2.39996;
    const distance = 0.035 * Math.sqrt(k);
    const candidate = { ...body, x: start.x + Math.cos(angle) * distance, z: start.z + Math.sin(angle) * distance };
    keepInside(outline, candidate, gap);
    if (isFree(candidate)) return { x: candidate.x, z: candidate.z };
  }
  return start;
}
