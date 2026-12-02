/**
 * Animaciones de la escena: las decoraciones «saltan» al aparecer y se encogen al quitarlas.
 * Con «reducir movimiento» activado en el sistema, todo cambia sin animación.
 */
import { useFrame } from "@react-three/fiber";
import { useRef, useState, type RefObject } from "react";
import { Matrix4, type InstancedMesh } from "three";
import { usePrefersReducedMotion } from "../useReducedMotion";

/** Rebote al final, como algo que cae y se acomoda. Va de 0 a 1. */
export function easeOutBack(t: number): number {
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

/**
 * Mantiene montado algo mientras se anima su salida. `progress` va de 0 (oculto) a 1 (visible)
 * y se lee dentro de useFrame.
 */
export function usePresence(show: boolean, seconds = 0.6): { present: boolean; progress: RefObject<number> } {
  const [present, setPresent] = useState(show);
  if (show && !present) setPresent(true);

  const reduced = usePrefersReducedMotion();
  const progress = useRef(0);

  useFrame((_, delta) => {
    const target = show ? 1 : 0;
    if (progress.current === target) return;
    const step = Math.min(delta, 0.05) / seconds;
    progress.current = reduced
      ? target
      : Math.min(1, Math.max(0, progress.current + (target > progress.current ? step : -step)));
    if (!show && progress.current === 0) setPresent(false);
  });

  return { present, progress };
}

/** Lo último que no estuvo vacío: así lo que sale se anima en su sitio aunque ya no esté en el plan. */
export function useKept<T>(value: T, isEmpty: (value: T) => boolean): T {
  const [kept, setKept] = useState(value);
  if (!isEmpty(value) && value !== kept) setKept(value);
  return isEmpty(value) ? kept : value;
}

/**
 * Escala de un elemento del grupo. `delay` (0 a 1) lo hace aparecer después que los demás:
 * así las piezas salen una tras otra.
 */
export function popScale(progress: number, delay: number): number {
  const spread = 0.5;
  const local = Math.min(1, Math.max(0, (progress - delay * spread) / (1 - spread)));
  return local <= 0 ? 0 : easeOutBack(local);
}

/** Dónde va cada copia de una pieza y cuándo aparece. */
export type Placement = { matrix: Matrix4; delay: number };

const scaled = new Matrix4();
const scaling = new Matrix4();

/**
 * Ref para un InstancedMesh: aplica `popScale` a cada copia. Solo trabaja mientras la animación
 * avanza o cambia algo.
 */
export function usePopInstances(placements: Placement[], progress: RefObject<number>) {
  const mesh = useRef<InstancedMesh>(null);
  const applied = useRef<{ mesh: InstancedMesh | null; placements: Placement[] | null; progress: number }>({
    mesh: null,
    placements: null,
    progress: -1,
  });

  useFrame(() => {
    const instanced = mesh.current;
    if (!instanced) return;
    const value = progress.current;
    const last = applied.current;
    if (last.mesh === instanced && last.placements === placements && last.progress === value) return;
    applied.current = { mesh: instanced, placements, progress: value };

    placements.forEach(({ matrix, delay }, index) => {
      const scale = popScale(value, delay);
      scaled.copy(matrix).multiply(scaling.makeScale(scale, scale, scale));
      instanced.setMatrixAt(index, scaled);
    });
    instanced.instanceMatrix.needsUpdate = true;
  });

  return mesh;
}
