/**
 * Medidas y posiciones que comparten el cuerpo de la torta, la crema y las decoraciones.
 * Coordenadas relativas a la base de la torta (encima del plato): x a la derecha, y hacia arriba,
 * z hacia la cámara.
 */
import { Matrix4, Vector3 } from "three";
import type { BorderId } from "@/lib/configurator/options";
import { random, sampleEdge, type EdgeSample, type Outline } from "./geometry";

/** Alto del plato. */
export const BOARD_HEIGHT = 0.05;
/** Radio del canto redondeado de arriba de la torta. */
export const BEVEL = 0.06;

export const UP = new Vector3(0, 1, 0);

/** Matriz de una pieza sobre el borde: x hacia afuera, y hacia arriba, z a lo largo del borde. */
export function edgeMatrix(sample: EdgeSample, y: number, size: readonly [number, number, number]): Matrix4 {
  const outward = new Vector3(sample.nx, 0, sample.nz);
  const along = new Vector3(-sample.nz, 0, sample.nx);
  return new Matrix4()
    .makeBasis(outward, UP, along)
    .scale(new Vector3(size[0], size[1], size[2]))
    .setPosition(sample.x, y, sample.z);
}

export type PipingRow = { samples: EdgeSample[]; y: number; size: readonly [number, number, number] };
export type Piping = { top: PipingRow; bottom: PipingRow };

/** Dónde va la crema de cada borde: arriba sobre el canto y abajo junto al plato. */
export function pipingRows(outline: Outline, height: number): { vintage: Piping; rosetones: Piping } {
  return {
    vintage: {
      top: { samples: sampleEdge(outline, 0.085, -0.02), y: height - 0.012, size: [0.045, 0.04, 0.065] },
      bottom: { samples: sampleEdge(outline, 0.09, 0.016), y: 0.026, size: [0.045, 0.042, 0.068] },
    },
    rosetones: {
      top: { samples: sampleEdge(outline, 0.12, -0.075), y: height - 0.014, size: [0.06, 0.06, 0.06] },
      bottom: { samples: sampleEdge(outline, 0.1, 0.022), y: 0, size: [0.05, 0.05, 0.05] },
    },
  };
}

export type Pearl = { x: number; y: number; z: number; radius: number; t: number };

/** Perlas doradas: sobre la crema del borde o, si no hay borde, en hilera sobre el canto. */
export function pearlPoints(
  outline: Outline,
  height: number,
  border: BorderId,
  piping: ReturnType<typeof pipingRows>,
): Pearl[] {
  const rand = random(17);
  const radius = () => 0.011 + rand() * 0.005;
  if (border === "vintage") {
    // Una perla sí y otra no, sobre la cabeza de cada conchita.
    return piping.vintage.top.samples
      .filter((_, index) => index % 2 === 0)
      .map((s) => ({ x: s.x - s.nz * 0.03, y: height + 0.04, z: s.z + s.nx * 0.03, radius: radius(), t: s.t }));
  }
  if (border === "rosetones") {
    return piping.rosetones.top.samples.map((s) => ({ x: s.x, y: height + 0.044, z: s.z, radius: radius(), t: s.t }));
  }
  return sampleEdge(outline, 0.06, -0.035).map((s) => ({ x: s.x, y: height + 0.006, z: s.z, radius: radius(), t: s.t }));
}

/** Hasta dónde llega la escarcha: por debajo de la crema del borde. */
export function glitterInset(border: BorderId): number {
  if (border === "vintage") return 0.06;
  if (border === "rosetones") return 0.1;
  return 0.065;
}

/** Altura (sobre la tapa) a la que se posan las mariposas del borde. */
export function rimHeight(border: BorderId): number {
  return border === "liso" ? 0.012 : 0.04;
}
