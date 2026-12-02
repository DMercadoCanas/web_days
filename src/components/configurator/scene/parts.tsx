/**
 * Piezas compartidas y ayudas para dibujar muchas copias de una pieza con una sola llamada.
 */
import { useFrame } from "@react-three/fiber";
import { useRef, type ReactNode, type RefObject } from "react";
import type { BufferGeometry, Color, MeshStandardMaterial } from "three";
import * as meshes from "./meshes";
import { usePopInstances, type Placement } from "./motion";

/** Piezas en tamaño unitario: se crean una vez y las usan todas las copias. */
export const PIECES = {
  shell: meshes.createShellGeometry(),
  rosette: meshes.createRosetteGeometry(),
  sphere: meshes.createSphereGeometry(),
  /** Margarita de 12 pétalos y florecita de 10. */
  daisy: meshes.createDaisyGeometry(12),
  sprig: meshes.createDaisyGeometry(10),
  flowerCenter: meshes.createFlowerCenterGeometry(),
  berry: meshes.createBerryGeometry(),
  berryLeaves: meshes.createBerryLeavesGeometry(),
  flake: meshes.createFlakeGeometry(),
  wing: meshes.createWingGeometry(),
  butterflyBody: meshes.createButterflyBodyGeometry(),
  candle: meshes.createCandleGeometry(),
  flame: meshes.createFlameGeometry(),
  stick: meshes.createStickGeometry(),
  bow: meshes.createBowGeometries(),
};

/** El tono de la crema, que se anima al cambiarlo; lo comparten el cuerpo y los bordes. */
export type Tone = { color: Color; roughness: number };

/** Ref para un material de crema: en cada cuadro copia el tono actual. */
export function useFrostingMaterial(tone: RefObject<Tone>) {
  const material = useRef<MeshStandardMaterial>(null);
  useFrame(() => {
    const target = material.current;
    if (!target) return;
    target.color.copy(tone.current.color);
    target.roughness = tone.current.roughness;
  });
  return material;
}

type InstancesProps = {
  geometry: BufferGeometry;
  placements: Placement[];
  progress: RefObject<number>;
  castShadow?: boolean;
  /** El material. */
  children: ReactNode;
};

/** Muchas copias de una pieza que aparecen con un saltito (ver `usePopInstances`). */
export function Instances({ geometry, placements, progress, castShadow = true, children }: InstancesProps) {
  const mesh = usePopInstances(placements, progress);
  if (placements.length === 0) return null;
  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, undefined, placements.length]}
      castShadow={castShadow}
      receiveShadow
      frustumCulled={false}
    >
      {children}
    </instancedMesh>
  );
}
