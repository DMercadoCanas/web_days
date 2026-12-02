/**
 * Acomodar a mano las decoraciones de encima de la torta (paso «Decoración»): la pieza se agarra
 * con el dedo o el mouse, sube, las vecinas se corren para hacerle lugar y, al soltarla, cae con un
 * rebote y una nubecita de confeti.
 *
 * Los toques se escuchan directo en el navegador, antes que la cámara: si empiezan sobre una pieza,
 * la torta no gira y la página no se desplaza. Si no, todo sigue como siempre.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { createContext, use, useEffect, useRef, type ReactNode, type RefObject } from "react";
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  Plane,
  PlaneGeometry,
  Ray,
  Raycaster,
  Vector2,
  Vector3,
  type Camera,
  type Group,
  type InstancedMesh,
  type Mesh,
} from "three";
import type { Design, Spot } from "@/lib/configurator/design";
import type { MovableId } from "@/lib/configurator/options";
import { useDesignStore } from "@/lib/configurator/store";
import { usePrefersReducedMotion } from "../useReducedMotion";
import { keepInside, settle, type Footprint, type Outline, type TopItem } from "./geometry";
import { easeOutBack, popScale } from "./motion";

/** Una pieza que se puede mover, donde la ubicó el plan de la torta (geometry.ts). */
export type ArrangePiece = {
  key: string;
  id: MovableId;
  x: number;
  z: number;
  circles: Footprint[];
  /** Ver Body en geometry.ts: el topper y la vela no se dejan empujar. */
  rank: number;
};

export const pieceKey = (id: MovableId, index: number) => `${id}:${index}`;

type Grab = {
  pointerId: number;
  key: string;
  /** Dónde empezó y dónde va el puntero, en la pantalla. */
  startX: number;
  startY: number;
  clientX: number;
  clientY: number;
  /** De la pieza al punto agarrado, para que no salte al agarrarla. Se mide en el primer cuadro. */
  offset: { x: number; z: number } | null;
  /** Dónde va en el aire (coordenadas de la torta). */
  x: number;
  z: number;
  released: boolean;
};

/** Adónde va una pieza mientras la torta no se vuelva a planear con ella en (fromX, fromZ). */
type Target = { x: number; z: number; fromX: number; fromZ: number };

/** Lo que comparten el Arranger y las piezas cuadro a cuadro, sin pasar por React. */
type Shared = {
  grab: Grab | null;
  /** La pieza que se está arrastrando y dónde va en el aire. */
  drag: { key: string; x: number; z: number } | null;
  /** Las vecinas que se corren mientras se arrastra, y todas las que se movieron al soltar. */
  targets: Map<string, Target>;
  /** Pieza bajo el mouse. */
  hover: string | null;
  /** Cuándo (reloj de la escena) saltan todas, para mostrar que se pueden mover. */
  hopAt: number;
  hopPending: boolean;
  /** Piezas que se pueden agarrar ahora (las que se están yendo no) y su zona para agarrarlas. */
  keys: Set<string>;
  hits: Map<string, Object3D>;
  /** Dónde y cuándo (reloj de la escena) cayó la última pieza soltada, para la nubecita. */
  burst: { start: number; x: number; z: number; size: number };
  land: (x: number, z: number, size: number, time: number) => void;
};

function createShared(): Shared {
  const shared: Shared = {
    grab: null,
    drag: null,
    targets: new Map(),
    hover: null,
    hopAt: -1,
    hopPending: false,
    keys: new Set(),
    hits: new Map(),
    burst: { start: -10, x: 0, z: 0, size: 0.1 },
    land: (x, z, size, time) => {
      shared.burst = { start: time, x, z, size };
    },
  };
  return shared;
}

const ArrangeContext = createContext<RefObject<Shared>>({ current: createShared() });

const raycaster = new Raycaster();
const ndc = new Vector2();
const inverse = new Matrix4();
const localRay = new Ray();
const topPlane = new Plane(new Vector3(0, 1, 0), 0);
const hitPoint = new Vector3();
const projected = new Vector3();

/** Punto de la tapa de la torta (en sus coordenadas) bajo un punto de la pantalla. */
function pointOnTop(
  clientX: number,
  clientY: number,
  canvas: HTMLCanvasElement,
  camera: Camera,
  cake: Object3D,
  top: number,
): { x: number; z: number } | null {
  const rect = canvas.getBoundingClientRect();
  ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  localRay.copy(raycaster.ray).applyMatrix4(inverse.copy(cake.matrixWorld).invert());
  topPlane.constant = -top;
  return localRay.intersectPlane(topPlane, hitPoint) ? { x: hitPoint.x, z: hitPoint.z } : null;
}

/**
 * La pieza bajo un punto de la pantalla. Con el dedo se perdona un poco: si no hay ninguna justo
 * ahí, vale la más cercana a menos de 28 px.
 */
function pieceAt(shared: Shared, clientX: number, clientY: number, canvas: HTMLCanvasElement, camera: Camera, forgiving: boolean) {
  const rect = canvas.getBoundingClientRect();
  ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const zones = [...shared.keys].flatMap((key) => shared.hits.get(key) ?? []);
  const [hit] = raycaster.intersectObjects(zones, false);
  if (hit) return hit.object.userData.key as string;
  if (!forgiving) return null;

  let best: string | null = null;
  let bestDistance = 28;
  for (const zone of zones) {
    zone.getWorldPosition(projected).project(camera);
    const x = rect.left + ((projected.x + 1) / 2) * rect.width;
    const y = rect.top + ((1 - projected.y) / 2) * rect.height;
    const distance = Math.hypot(x - clientX, y - clientY);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = zone.userData.key as string;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------------------------
// El que mueve las piezas
// ---------------------------------------------------------------------------------------------

type ArrangerProps = {
  /** El grupo de la torta: las piezas se mueven sobre su tapa, a la altura `top`. */
  cake: RefObject<Group | null>;
  outline: Outline;
  radius: number;
  top: number;
  /** Cuánto se apartan del borde (edgeGap). */
  gap: number;
  pieces: ArrangePiece[];
  /** Las decoraciones, que dibujan cada pieza con MovablePiece. */
  children: ReactNode;
};

export function Arranger({ cake, outline, radius, top, gap, pieces, children }: ArrangerProps) {
  const shared = useRef<Shared>(createShared());
  const arranging = useDesignStore((state) => state.arranging);
  const arrange = useDesignStore((state) => state.arrange);
  const gl = useThree((state) => state.gl);
  const get = useThree((state) => state.get);
  const reduced = usePrefersReducedMotion();
  const ring = useRef<Mesh>(null);
  const ringMaterial = useRef<MeshBasicMaterial>(null);

  useEffect(() => {
    shared.current.keys = new Set(pieces.map((piece) => piece.key));
  }, [pieces]);

  // Al abrir el paso «Decoración», las piezas dan un saltito en ola.
  useEffect(() => {
    if (arranging) shared.current.hopPending = true;
  }, [arranging]);

  useEffect(() => {
    if (!arranging) return;
    const s = shared.current;
    const canvas = gl.domElement;
    const surface = canvas.parentElement;
    if (!surface) return;
    /** Dedos apoyados que no agarraron nada: con uno girando la torta, otro no agarra piezas. */
    const fingers = new Set<number>();

    const onPointerDown = (event: PointerEvent) => {
      if (s.grab) {
        // Mientras se arrastra una pieza, otro dedo no gira la torta.
        event.stopPropagation();
        event.preventDefault();
        return;
      }
      if (event.pointerType === "mouse" ? event.button !== 0 : fingers.size > 0) {
        if (event.pointerType !== "mouse") fingers.add(event.pointerId);
        return;
      }
      const key = pieceAt(s, event.clientX, event.clientY, canvas, get().camera, event.pointerType !== "mouse");
      if (!key) {
        if (event.pointerType !== "mouse") fingers.add(event.pointerId);
        return;
      }
      // La cámara (OrbitControls) y React Three Fiber no se enteran de este toque.
      event.stopPropagation();
      event.preventDefault();
      s.grab = {
        pointerId: event.pointerId,
        key,
        startX: event.clientX,
        startY: event.clientY,
        clientX: event.clientX,
        clientY: event.clientY,
        offset: null,
        x: 0,
        z: 0,
        released: false,
      };
      s.targets.clear();
      s.hover = null;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Sin captura igual funciona: los movimientos se escuchan en la ventana.
      }
      canvas.style.cursor = "grabbing";
    };

    const onPointerMove = (event: PointerEvent) => {
      if (s.grab) {
        if (event.pointerId === s.grab.pointerId) {
          s.grab.clientX = event.clientX;
          s.grab.clientY = event.clientY;
        }
        return;
      }
      if (event.pointerType !== "mouse") return;
      const key =
        event.target === canvas && event.buttons === 0
          ? pieceAt(s, event.clientX, event.clientY, canvas, get().camera, false)
          : null;
      if (key === s.hover) return;
      s.hover = key;
      canvas.style.cursor = key ? "grab" : "";
    };

    const onPointerUp = (event: PointerEvent) => {
      fingers.delete(event.pointerId);
      if (!s.grab || event.pointerId !== s.grab.pointerId) return;
      // Se suelta en el próximo cuadro, con la torta al día.
      s.grab.released = true;
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        // Ya estaba liberado.
      }
      canvas.style.cursor = "";
    };

    // En el celular, arrastrar una pieza no desplaza la página (el resto de la torta sí).
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (s.grab || (event.touches.length === 1 && touch && pieceAt(s, touch.clientX, touch.clientY, canvas, get().camera, true))) {
        event.preventDefault();
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      if (s.grab) event.preventDefault();
    };

    surface.addEventListener("pointerdown", onPointerDown, { capture: true });
    surface.addEventListener("touchstart", onTouchStart, { passive: false });
    surface.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      surface.removeEventListener("pointerdown", onPointerDown, { capture: true });
      surface.removeEventListener("touchstart", onTouchStart);
      surface.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      // Si se cambia de paso con una pieza en la mano, vuelve a su lugar.
      s.grab = null;
      s.drag = null;
      s.hover = null;
      s.targets.clear();
      canvas.style.cursor = "";
    };
  }, [arranging, gl, get]);

  useFrame(({ clock, camera }, delta) => {
    const s = shared.current;
    if (s.hopPending) {
      s.hopPending = false;
      if (!reduced) s.hopAt = clock.elapsedTime;
    }

    const grab = s.grab;
    const group = cake.current;
    const index = grab ? pieces.findIndex((piece) => piece.key === grab.key) : -1;
    if (!grab || !group || index < 0) {
      // La quitaron mientras se arrastraba, o no hay nada en la mano.
      if (grab) {
        s.grab = null;
        s.drag = null;
        s.targets.clear();
      }
      fadeRing(ring.current, ringMaterial.current, 0, delta);
      return;
    }

    // Sigue al puntero sobre la tapa, sin salirse de la torta.
    const piece = pieces[index];
    const canvas = gl.domElement;
    if (!grab.offset) {
      const start = pointOnTop(grab.startX, grab.startY, canvas, camera, group, top);
      grab.offset = start ? { x: piece.x - start.x, z: piece.z - start.z } : { x: 0, z: 0 };
      grab.x = piece.x;
      grab.z = piece.z;
    }
    const point = pointOnTop(grab.clientX, grab.clientY, canvas, camera, group, top);
    if (point) {
      grab.x = point.x + grab.offset.x;
      grab.z = point.z + grab.offset.z;
    }
    const air = { x: grab.x, z: grab.z, circles: piece.circles };
    keepInside(outline, air, gap);

    // Donde caería: las vecinas se corren para hacerle lugar (el topper y la vela no).
    const bodies = pieces.map((other) =>
      other.key === piece.key ? { ...air, rank: 2 } : { x: other.x, z: other.z, circles: other.circles, rank: other.rank },
    );
    settle(bodies, outline, gap, 8);
    const moved = (i: number) => Math.abs(bodies[i].x - pieces[i].x) > 1e-4 || Math.abs(bodies[i].z - pieces[i].z) > 1e-4;

    if (grab.released) {
      s.grab = null;
      s.drag = null;
      s.targets.clear();
      // Un toque sin mover nada solo hace saltar la pieza.
      if (!pieces.some((_, i) => moved(i))) return;
      // Cada pieza sale ya hacia su nuevo lugar, sin esperar a que React vuelva a dibujar la torta.
      pieces.forEach((other, i) => {
        if (moved(i)) s.targets.set(other.key, { x: bodies[i].x, z: bodies[i].z, fromX: other.x, fromZ: other.z });
      });
      const spots = new Map<MovableId, Spot[]>();
      pieces.forEach((other, i) => {
        const list = spots.get(other.id) ?? [];
        list.push([bodies[i].x / radius, bodies[i].z / radius]);
        spots.set(other.id, list);
      });
      arrange(Object.fromEntries(spots) as Design["spots"]);
      return;
    }

    s.drag = { key: piece.key, x: air.x, z: air.z };
    pieces.forEach((other, i) => {
      if (i === index) return;
      if (moved(i)) s.targets.set(other.key, { x: bodies[i].x, z: bodies[i].z, fromX: other.x, fromZ: other.z });
      else s.targets.delete(other.key);
    });

    // Un aro lila marca dónde va a caer.
    const mesh = ring.current;
    if (mesh) {
      const size = Math.max(...piece.circles.map((c) => Math.hypot(c.dx, c.dz) + c.r)) * 1.3 + 0.02;
      const pulse = reduced ? 1 : 1 + 0.07 * Math.sin(clock.elapsedTime * 7);
      mesh.position.set(bodies[index].x, top + 0.006, bodies[index].z);
      mesh.scale.setScalar(size * pulse);
    }
    fadeRing(mesh, ringMaterial.current, 0.85, delta);
  });

  return (
    <ArrangeContext value={shared}>
      {children}
      <mesh ref={ring} rotation-x={-Math.PI / 2} visible={false} renderOrder={10}>
        <ringGeometry args={[0.78, 1, 48]} />
        <meshBasicMaterial
          ref={ringMaterial}
          color="#8f6cc8"
          transparent
          opacity={0}
          depthTest={false}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <Puff top={top} />
    </ArrangeContext>
  );
}

function fadeRing(mesh: Mesh | null, material: MeshBasicMaterial | null, target: number, delta: number) {
  if (!mesh || !material) return;
  material.opacity += (target - material.opacity) * (1 - Math.exp(-delta * 14));
  mesh.visible = material.opacity > 0.01;
}

// ---------------------------------------------------------------------------------------------
// Cada pieza
// ---------------------------------------------------------------------------------------------

const HIT_CYLINDER = new CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0);
const HIT_BOX = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const HIT_MATERIAL = new MeshBasicMaterial();

/** Zona para agarrar una pieza, desde su base: un cilindro o una caja. */
export type Hit = { radius: number; height: number } | { width: number; height: number; depth: number };

/** Cuánto sube la pieza al agarrarla. */
const LIFT = 0.14;
const GRAVITY = 14;

type Motion = {
  x: number;
  z: number;
  vx: number;
  vz: number;
  /** Altura sobre la torta. */
  y: number;
  vy: number;
  /** Aplastón al caer (positivo: más chata y ancha). */
  squash: number;
  squashV: number;
  grow: number;
  growV: number;
  /** Se inclina hacia donde va. */
  leanX: number;
  leanXV: number;
  leanZ: number;
  leanZV: number;
  /** Aparición propia: para las piezas que llegan cuando la decoración ya estaba. */
  pop: number;
  hopSeen: number;
  hopTime: number;
  dragged: boolean;
  dropped: boolean;
};

type MovablePieceProps = {
  id: MovableId;
  index: number;
  /** Dónde la ubicó el plan de la torta. */
  item: TopItem;
  top: number;
  /** Cuánto se ve la decoración (aparece y se va con un saltito, ver usePresence). */
  progress: RefObject<number>;
  delay: number;
  hit: Hit;
  /** Tamaño de la nubecita al caer. */
  size: number;
  children: ReactNode;
};

/**
 * Una pieza sobre la torta que se puede arrastrar. Va con resortes: sigue al dedo, se inclina al
 * moverse, cae con gravedad y se aplasta un poco al tocar la torta.
 */
export function MovablePiece({ id, index, item, top, progress, delay, hit, size, children }: MovablePieceProps) {
  const key = pieceKey(id, index);
  const shared = use(ArrangeContext);
  const reduced = usePrefersReducedMotion();
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const zone = useRef<Mesh>(null);
  const motion = useRef<Motion>(null);

  useEffect(() => {
    const mesh = zone.current;
    const hits = shared.current.hits;
    if (!mesh) return;
    hits.set(key, mesh);
    return () => {
      if (hits.get(key) === mesh) hits.delete(key);
    };
  }, [key, shared]);

  useFrame(({ clock }, rawDelta) => {
    const group = root.current;
    const inner = body.current;
    if (!group || !inner) return;
    const s = shared.current;
    const dt = Math.min(rawDelta, 1 / 30);

    // Adónde va: con el dedo, adonde la corrieron o adonde la ubicó el plan.
    const dragging = s.drag?.key === key;
    let tx = item.x;
    let tz = item.z;
    const target = s.targets.get(key);
    if (dragging && s.drag) {
      tx = s.drag.x;
      tz = s.drag.z;
    } else if (target && target.fromX === item.x && target.fromZ === item.z) {
      tx = target.x;
      tz = target.z;
    } else if (target) {
      // Llegó el plan nuevo.
      s.targets.delete(key);
    }

    const m = (motion.current ??= {
      x: tx,
      z: tz,
      vx: 0,
      vz: 0,
      y: 0,
      vy: 0,
      squash: 0,
      squashV: 0,
      grow: 1,
      growV: 0,
      leanX: 0,
      leanXV: 0,
      leanZ: 0,
      leanZV: 0,
      pop: progress.current >= 1 ? 0 : 1,
      hopSeen: s.hopAt,
      hopTime: -1,
      dragged: false,
      dropped: false,
    });
    if (m.dragged && !dragging) m.dropped = true;
    m.dragged = dragging;

    if (reduced) {
      Object.assign(m, { x: tx, z: tz, vx: 0, vz: 0, y: dragging ? LIFT * 0.5 : 0, vy: 0, squash: 0, squashV: 0 });
      Object.assign(m, { grow: dragging ? 1.1 : 1, growV: 0, leanX: 0, leanXV: 0, leanZ: 0, leanZV: 0, pop: 1, dropped: false });
    } else {
      // Saltito en ola al abrir el paso «Decoración».
      if (s.hopAt !== m.hopSeen) {
        m.hopSeen = s.hopAt;
        m.hopTime = s.hopAt + 0.1 + ((Math.atan2(tx, -tz) + Math.PI) / (Math.PI * 2)) * 0.45;
      }
      if (m.hopTime >= 0 && clock.elapsedTime >= m.hopTime) {
        m.hopTime = -1;
        if (!dragging && m.y <= 0.001) m.vy = 1.5;
      }

      // Resortes, en pasos cortos para que no se desarmen si el celular va lento.
      const steps = Math.max(1, Math.ceil(dt * 120));
      const h = dt / steps;
      const [stiffness, damping] = dragging ? [900, 60] : [130, 14];
      const grow = dragging ? 1.14 : s.hover === key ? 1.08 : 1;
      for (let step = 0; step < steps; step++) {
        m.vx += (stiffness * (tx - m.x) - damping * m.vx) * h;
        m.vz += (stiffness * (tz - m.z) - damping * m.vz) * h;
        m.x += m.vx * h;
        m.z += m.vz * h;

        if (dragging) {
          m.vy += (260 * (LIFT - m.y) - 18 * m.vy) * h;
          m.y += m.vy * h;
        } else if (m.y > 0 || m.vy > 0) {
          m.vy -= GRAVITY * h;
          m.y += m.vy * h;
          if (m.y <= 0) {
            const impact = -m.vy;
            m.y = 0;
            m.vy = impact > 0.6 ? impact * 0.28 : 0;
            m.squashV += impact * 2.2;
            if (m.dropped) {
              m.dropped = false;
              s.land(m.x, m.z, size, clock.elapsedTime);
            }
          }
        }

        m.squashV += (-520 * m.squash - 10 * m.squashV) * h;
        m.squash += m.squashV * h;
        m.growV += (300 * (grow - m.grow) - 14 * m.growV) * h;
        m.grow += m.growV * h;
        const leanX = Math.max(-0.45, Math.min(0.45, m.vz * 0.16));
        const leanZ = Math.max(-0.45, Math.min(0.45, -m.vx * 0.16));
        m.leanXV += (200 * (leanX - m.leanX) - 9 * m.leanXV) * h;
        m.leanZV += (200 * (leanZ - m.leanZ) - 9 * m.leanZV) * h;
        m.leanX += m.leanXV * h;
        m.leanZ += m.leanZV * h;
      }
      m.pop = Math.min(1, m.pop + dt / 0.45);
    }

    group.position.set(m.x, top, m.z);
    inner.position.y = m.y;
    inner.rotation.set(m.leanX, 0, m.leanZ);
    const scale = popScale(progress.current, delay) * easeOutBack(m.pop) * m.grow;
    const squash = Math.max(-0.35, Math.min(0.35, m.squash));
    inner.scale.set(scale * (1 + squash * 0.5), scale * (1 - squash), scale * (1 + squash * 0.5));
  });

  const box = "width" in hit;
  return (
    <group ref={root}>
      <group ref={body}>{children}</group>
      <mesh
        ref={zone}
        geometry={box ? HIT_BOX : HIT_CYLINDER}
        material={HIT_MATERIAL}
        scale={box ? [hit.width, hit.height, hit.depth] : [hit.radius, hit.height, hit.radius]}
        visible={false}
        userData={{ key }}
      />
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Nubecita al caer
// ---------------------------------------------------------------------------------------------

const CONFETTI = ["#b79ad9", "#f2a6b8", "#e5bf6a", "#c9afe9", "#f7c6d4"];
const BITS = 10;
const BIT = new PlaneGeometry(1, 0.6);
const dummy = new Object3D();

/** Un aro que se abre y confeti de colores donde cae una pieza. */
function Puff({ top }: { top: number }) {
  const shared = use(ArrangeContext);
  const reduced = usePrefersReducedMotion();
  const ring = useRef<Mesh>(null);
  const ringMaterial = useRef<MeshBasicMaterial>(null);
  const bits = useRef<InstancedMesh>(null);

  useEffect(() => {
    const mesh = bits.current;
    if (!mesh) return;
    const color = new Color();
    for (let i = 0; i < BITS; i++) mesh.setColorAt(i, color.set(CONFETTI[i % CONFETTI.length]));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ clock }) => {
    const disc = ring.current;
    const material = ringMaterial.current;
    const mesh = bits.current;
    if (!disc || !material || !mesh) return;
    const { start, x, z, size } = shared.current.burst;
    const t = clock.elapsedTime - start;
    const active = !reduced && t >= 0 && t < 0.75;
    disc.visible = active && t < 0.45;
    mesh.visible = active;
    if (!active) return;

    const k = Math.min(1, t / 0.45);
    disc.position.set(x, top + 0.008, z);
    disc.scale.setScalar(size * (1 + 1.6 * (1 - (1 - k) ** 3)));
    material.opacity = 0.7 * (1 - k);

    for (let i = 0; i < BITS; i++) {
      const angle = (i / BITS) * Math.PI * 2 + i * 0.37;
      const reach = size * 0.6 + (0.45 + ((i * 0.618) % 1) * 0.35) * t;
      const up = 0.9 + ((i * 0.382) % 1) * 0.5;
      dummy.position.set(x + Math.cos(angle) * reach, top + 0.02 + up * t - 3.2 * t * t, z + Math.sin(angle) * reach);
      dummy.rotation.set(t * 9 + i, t * 7 + i * 2, 0);
      dummy.scale.setScalar(0.024 * Math.max(0, 1 - t / 0.75));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <mesh ref={ring} rotation-x={-Math.PI / 2} visible={false} renderOrder={10}>
        <ringGeometry args={[0.84, 1, 40]} />
        <meshBasicMaterial ref={ringMaterial} color="#b79ad9" transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <instancedMesh ref={bits} args={[BIT, undefined, BITS]} visible={false} frustumCulled={false}>
        <meshStandardMaterial side={DoubleSide} roughness={0.5} />
      </instancedMesh>
    </>
  );
}
