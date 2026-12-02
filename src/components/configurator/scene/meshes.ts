/**
 * Geometrías de la torta y sus decoraciones. Las piezas pequeñas se crean en tamaño unitario y se
 * ubican y escalan al dibujarlas. Formas suaves y redondeadas, de juguete.
 */
import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  OctahedronGeometry,
  Shape,
  ShapeGeometry,
  ShapeUtils,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import type { Outline } from "./geometry";

/** Recalcula normales suaves, uniendo los vértices repetidos de las costuras. */
function smoothNormals(geometry: BufferGeometry): BufferGeometry {
  geometry.deleteAttribute("normal");
  geometry.deleteAttribute("uv");
  const merged = mergeVertices(geometry);
  merged.computeVertexNormals();
  geometry.dispose();
  return merged;
}

/** Mueve cada vértice con `move`. */
function deform(geometry: BufferGeometry, move: (vertex: Vector3) => void): BufferGeometry {
  const position = geometry.getAttribute("position");
  const vertex = new Vector3();
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    move(vertex);
    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  return geometry;
}

function fromArrays(position: number[], normal: number[], index: number[]): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}

/** Une dos anillos consecutivos de `n` vértices con caras hacia afuera. */
function stitch(index: number[], lower: number, upper: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = lower + i;
    const b = lower + ((i + 1) % n);
    const c = upper + i;
    const d = upper + ((i + 1) % n);
    index.push(a, d, b, a, c, d);
  }
}

// ---------------------------------------------------------------------------------------------
// Torta
// ---------------------------------------------------------------------------------------------

/**
 * Cuerpo de la torta (y la base): paredes rectas, el borde de arriba redondeado y la tapa plana.
 * El fondo queda abierto porque la cámara nunca baja tanto.
 */
export function createBodyGeometry(outline: Outline, height: number, bevel: number, segments = 6): BufferGeometry {
  const { points, normals } = outline;
  const n = points.length;
  const rings = [{ y: 0, inset: 0, angle: 0 }];
  for (let k = 0; k <= segments; k++) {
    const angle = (k / segments) * (Math.PI / 2);
    rings.push({ y: height - bevel + bevel * Math.sin(angle), inset: bevel * (1 - Math.cos(angle)), angle });
  }

  const position: number[] = [];
  const normal: number[] = [];
  for (const ring of rings) {
    const across = Math.cos(ring.angle);
    const up = Math.sin(ring.angle);
    for (let i = 0; i < n; i++) {
      position.push(points[i].x - normals[i].x * ring.inset, ring.y, points[i].y - normals[i].y * ring.inset);
      normal.push(normals[i].x * across, up, normals[i].y * across);
    }
  }

  const index: number[] = [];
  for (let r = 0; r < rings.length - 1; r++) stitch(index, r * n, (r + 1) * n, n);

  // La tapa es el último anillo, triangulado, con las caras hacia arriba.
  const capStart = (rings.length - 1) * n;
  const cap = Array.from(
    { length: n },
    (_, i) => new Vector2(position[(capStart + i) * 3], position[(capStart + i) * 3 + 2]),
  );
  for (const [i, j, k] of ShapeUtils.triangulateShape(cap, [])) {
    const ux = cap[j].x - cap[i].x;
    const uz = cap[j].y - cap[i].y;
    const vx = cap[k].x - cap[i].x;
    const vz = cap[k].y - cap[i].y;
    if (uz * vx - ux * vz >= 0) index.push(capStart + i, capStart + j, capStart + k);
    else index.push(capStart + i, capStart + k, capStart + j);
  }

  return fromArrays(position, normal, index);
}

/** Cinta alrededor de la torta: una franja vertical que sigue el contorno, `offset` hacia afuera. */
export function createBandGeometry(outline: Outline, offset: number, bottom: number, top: number): BufferGeometry {
  const { points, normals } = outline;
  const n = points.length;
  const position: number[] = [];
  const normal: number[] = [];
  for (const y of [bottom, top]) {
    for (let i = 0; i < n; i++) {
      position.push(points[i].x + normals[i].x * offset, y, points[i].y + normals[i].y * offset);
      normal.push(normals[i].x, 0, normals[i].y);
    }
  }
  const index: number[] = [];
  stitch(index, 0, n, n);
  return fromArrays(position, normal, index);
}

/** Tapa plana con la forma de `points` (en planta, x y z), mirando hacia arriba en y = 0. */
export function createCapGeometry(points: Vector2[]): BufferGeometry {
  const geometry = new ShapeGeometry(new Shape(points.map((p) => new Vector2(p.x, -p.y))), 1);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

// ---------------------------------------------------------------------------------------------
// Crema
// ---------------------------------------------------------------------------------------------

/**
 * Conchita de crema del borde vintage: una gota acanalada. Mide 2 de largo en z (a lo largo del
 * borde), con la cabeza gruesa hacia +z y la cola delgada hacia -z.
 */
export function createShellGeometry(): BufferGeometry {
  const geometry = deform(new SphereGeometry(1, 24, 16), (v) => {
    const along = (v.z + 1) / 2;
    const taper = 0.3 + 0.7 * Math.sqrt(along);
    const ridge = 1 + 0.12 * Math.cos(Math.atan2(v.y, v.x) * 8);
    v.x *= taper * ridge;
    v.y *= taper * ridge;
  });
  return smoothNormals(geometry);
}

/** Roseta de crema: una cúpula con la espiral que deja la manga. Base en y = 0, radio 1. */
export function createRosetteGeometry(): BufferGeometry {
  const geometry = deform(new SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), (v) => {
    const polar = Math.acos(Math.min(1, v.y));
    const azimuth = Math.atan2(v.z, v.x);
    const swirl = 1 + 0.14 * Math.cos(2 * azimuth + 9 * polar) * Math.sin(polar * 2 + 0.35);
    v.multiplyScalar(swirl);
    v.y *= 0.78;
  });
  return smoothNormals(geometry);
}

// ---------------------------------------------------------------------------------------------
// Decoraciones
// ---------------------------------------------------------------------------------------------

export function createSphereGeometry(): BufferGeometry {
  return new SphereGeometry(1, 16, 12);
}

/** Pétalo (o hoja): nace en el origen, mide 1 hacia +x y se curva hacia arriba. */
function createPetalGeometry(): BufferGeometry {
  const geometry = deform(new SphereGeometry(1, 14, 8), (v) => {
    const along = (v.x + 1) / 2;
    const width = 0.3 * (0.3 + 0.7 * Math.sqrt(along));
    v.set(along, v.y * 0.055 + 0.16 * along * along, v.z * width);
  });
  return smoothNormals(geometry);
}

/** Copias de una pieza, cada una con su matriz, unidas en una sola geometría (se dibuja de una vez). */
function repeat(piece: BufferGeometry, matrices: Matrix4[]): BufferGeometry {
  const copies = matrices.map((matrix) => piece.clone().applyMatrix4(matrix));
  const merged = mergeGeometries(copies);
  copies.forEach((copy) => copy.dispose());
  piece.dispose();
  return merged;
}

/** Los pétalos de una margarita, en rueda alrededor del origen. */
export function createDaisyGeometry(petals: number): BufferGeometry {
  return repeat(
    createPetalGeometry(),
    Array.from({ length: petals }, (_, k) => new Matrix4().makeRotationY((k / petals) * Math.PI * 2)),
  );
}

/** Las cinco hojitas verdes de la fresa, abiertas en su base (la fresa mide 1 de alto). */
export function createBerryLeavesGeometry(): BufferGeometry {
  const leaf = new Matrix4().makeRotationZ(-0.1).multiply(new Matrix4().makeScale(0.42, 0.42, 0.55));
  return repeat(
    createPetalGeometry(),
    Array.from({ length: 5 }, (_, k) => new Matrix4().makeRotationY((k / 5) * Math.PI * 2 + 0.4).multiply(leaf)),
  );
}

/** Centro de la margarita: una cúpula achatada. */
export function createFlowerCenterGeometry(): BufferGeometry {
  return deform(new SphereGeometry(1, 16, 10), (v) => {
    v.y *= 0.55;
  });
}

/**
 * Fresa entera: base redondeada en y = 0 y la punta en y = 1. Conserva las coordenadas de
 * textura del torno para las semillas.
 */
export function createBerryGeometry(): BufferGeometry {
  const profile = Array.from({ length: 18 }, (_, i) => {
    const s = i / 17;
    const radius = Math.sin(Math.PI * s) ** (0.5 + 0.4 * s) * (1 - 0.35 * s) * 0.48;
    return new Vector2(radius, s);
  });
  return new LatheGeometry(profile, 22);
}

/** Escarcha: un rombo diminuto que destella al girar. */
export function createFlakeGeometry(): BufferGeometry {
  return new OctahedronGeometry(1, 0);
}

/** Ala derecha de mariposa en el plano xy: el cuerpo va sobre el eje y, el ala crece hacia +x. */
export function createWingGeometry(): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(0, 0.05);
  shape.bezierCurveTo(0.2, 0.44, 0.72, 0.64, 0.94, 0.38);
  shape.bezierCurveTo(1.04, 0.2, 0.8, 0.03, 0.4, 0);
  shape.bezierCurveTo(0.74, -0.12, 0.76, -0.54, 0.44, -0.6);
  shape.bezierCurveTo(0.22, -0.64, 0.06, -0.36, 0, -0.08);
  shape.closePath();
  return new ShapeGeometry(shape, 10);
}

export function createButterflyBodyGeometry(): BufferGeometry {
  return new CapsuleGeometry(0.05, 0.62, 4, 8);
}

/** Vela torcida de 1 de alto, con la base en el origen. */
export function createCandleGeometry(): BufferGeometry {
  const geometry = new CylinderGeometry(0.1, 0.1, 1, 24, 32);
  geometry.translate(0, 0.5, 0);
  deform(geometry, (v) => {
    if (Math.hypot(v.x, v.z) < 1e-6) return;
    const twist = 1 + 0.08 * Math.cos(4 * Math.atan2(v.z, v.x) + v.y * 18);
    v.x *= twist;
    v.z *= twist;
  });
  return smoothNormals(geometry);
}

/** Llama: una gota con la base en el origen y 1 de alto. */
export function createFlameGeometry(): BufferGeometry {
  const geometry = deform(new SphereGeometry(1, 16, 12), (v) => {
    const pinch = v.y > 0 ? 1 - 0.8 * v.y ** 1.4 : 1;
    v.set(v.x * pinch * 0.32, (v.y + 1) * 0.5, v.z * pinch * 0.32);
  });
  return smoothNormals(geometry);
}

export function createStickGeometry(): BufferGeometry {
  return new CylinderGeometry(1, 1, 1, 8);
}

/** Moño de la cinta: dos lazos, el nudo y dos puntas, mirando hacia +z. Mide unos 0,16 de ancho. */
export function createBowGeometries() {
  const loop = new TorusGeometry(0.042, 0.012, 8, 24);
  loop.scale(1, 0.62, 0.55);
  const knot = createSphereGeometry();
  const tail = new BoxGeometry(0.024, 0.085, 0.006);
  tail.translate(0, -0.0425, 0);
  return { loop, knot, tail };
}
