/**
 * Decoraciones de la torta. Cada una aparece con un saltito y se encoge al quitarla, en su sitio.
 * Dónde va cada cosa se decide en geometry.ts (planTop) y layout.ts; aquí solo se dibuja.
 */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import {
  AdditiveBlending,
  DoubleSide,
  Euler,
  Matrix4,
  Quaternion,
  Vector3,
  type Group,
  type Mesh,
  type SpriteMaterial,
  type Vector2,
} from "three";
import { usePrefersReducedMotion } from "../useReducedMotion";
import { contains, edgeToward, offsetPoints, random, sampleEdge, TOPPER, type Outline, type TopItem } from "./geometry";
import { UP, type Pearl } from "./layout";
import { createBandGeometry, createCapGeometry } from "./meshes";
import { popScale, usePresence, useKept, type Placement } from "./motion";
import { Instances, PIECES } from "./parts";
import { createBerryTexture, createGlitterTexture, createGlowTexture, createTextTexture, drawScript, loadScriptFont } from "./textures";

const GOLD = "#e5bf6a";
const GOLD_DARK = "#a87c2f";

const isEmptyList = (list: readonly unknown[]) => list.length === 0;
const isNull = (value: unknown) => value === null;
const groupDelay = (index: number, count: number) => (count > 1 ? index / (count - 1) : 0);

/** Matriz de algo puesto sobre la torta: girado, un poco inclinado y con su tamaño. */
function itemMatrix(item: TopItem, y: number, size: number): Matrix4 {
  const axis = new Vector3(Math.cos(item.tiltDirection), 0, Math.sin(item.tiltDirection));
  const rotation = new Quaternion()
    .setFromAxisAngle(axis, item.tilt)
    .multiply(new Quaternion().setFromAxisAngle(UP, item.spin));
  const scale = size * item.scale;
  return new Matrix4().compose(new Vector3(item.x, y + item.lift, item.z), rotation, new Vector3(scale, scale, scale));
}

// ---------------------------------------------------------------------------------------------
// Flores
// ---------------------------------------------------------------------------------------------

const FLOWER_CENTER = new Matrix4().compose(new Vector3(0, 0.07, 0), new Quaternion(), new Vector3(0.28, 0.28, 0.28));

type DaisiesProps = {
  items: TopItem[];
  top: number;
  show: boolean;
  color: string;
  /** Largo del pétalo. */
  size: number;
  petals: number;
};

/** Margaritas (y las florecitas, que son margaritas pequeñas y blancas). */
export function Daisies({ items, top, show, color, size, petals }: DaisiesProps) {
  const { present, progress } = usePresence(show);
  const kept = useKept(items, isEmptyList);

  const placements = useMemo(() => {
    const petalPlacements: Placement[] = [];
    const centerPlacements: Placement[] = [];
    kept.forEach((item, index) => {
      const delay = groupDelay(index, kept.length);
      const flower = itemMatrix(item, top + 0.012, size);
      for (let k = 0; k < petals; k++) {
        const petal = new Matrix4().makeRotationY((k / petals) * Math.PI * 2);
        petalPlacements.push({ matrix: flower.clone().multiply(petal), delay });
      }
      centerPlacements.push({ matrix: flower.clone().multiply(FLOWER_CENTER), delay });
    });
    return { petals: petalPlacements, centers: centerPlacements };
  }, [kept, top, size, petals]);

  if (!present) return null;
  return (
    <>
      <Instances geometry={PIECES.petal} placements={placements.petals} progress={progress}>
        <meshStandardMaterial color={color} roughness={0.55} />
      </Instances>
      <Instances geometry={PIECES.flowerCenter} placements={placements.centers} progress={progress}>
        <meshStandardMaterial color="#f2c14e" roughness={0.65} />
      </Instances>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Fresas
// ---------------------------------------------------------------------------------------------

/** Alto de una fresa. */
const BERRY_SIZE = 0.13;
const BERRY_LEAF = new Matrix4().makeRotationZ(-0.1).multiply(new Matrix4().makeScale(0.42, 0.42, 0.55));

export function Berries({ items, top, show }: { items: TopItem[]; top: number; show: boolean }) {
  const { present, progress } = usePresence(show);
  const kept = useKept(items, isEmptyList);
  const texture = useMemo(() => (present ? createBerryTexture() : null), [present]);
  useEffect(() => () => texture?.dispose(), [texture]);

  const placements = useMemo(() => {
    const berries: Placement[] = [];
    const leaves: Placement[] = [];
    kept.forEach((item, index) => {
      const delay = groupDelay(index, kept.length);
      const berry = itemMatrix(item, top - 0.004, BERRY_SIZE);
      berries.push({ matrix: berry, delay });
      for (let k = 0; k < 5; k++) {
        const around = new Matrix4().makeRotationY((k / 5) * Math.PI * 2 + 0.4);
        leaves.push({ matrix: berry.clone().multiply(around).multiply(BERRY_LEAF), delay });
      }
    });
    return { berries, leaves };
  }, [kept, top]);

  if (!present) return null;
  return (
    <>
      <Instances geometry={PIECES.berry} placements={placements.berries} progress={progress}>
        <meshStandardMaterial map={texture} roughness={0.3} />
      </Instances>
      <Instances geometry={PIECES.petal} placements={placements.leaves} progress={progress}>
        <meshStandardMaterial color="#4c9a3c" roughness={0.6} />
      </Instances>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Perlas
// ---------------------------------------------------------------------------------------------

export function Pearls({ pearls, show }: { pearls: Pearl[]; show: boolean }) {
  const { present, progress } = usePresence(show, 0.8);
  const placements = useMemo(
    () =>
      pearls.map((p) => ({
        matrix: new Matrix4().makeScale(p.radius, p.radius, p.radius).setPosition(p.x, p.y, p.z),
        delay: p.t,
      })),
    [pearls],
  );

  if (!present) return null;
  return (
    <Instances geometry={PIECES.sphere} placements={placements} progress={progress}>
      <meshStandardMaterial color={GOLD} metalness={1} roughness={0.25} />
    </Instances>
  );
}

// ---------------------------------------------------------------------------------------------
// Mariposas
// ---------------------------------------------------------------------------------------------

type Perch = {
  position: Vector3;
  quaternion: Quaternion;
  size: number;
  /** Ángulo de las alas: de casi cerradas a abiertas. */
  open: readonly [number, number];
  phase: number;
  delay: number;
};

/** Cuatro mariposas en los lados y dos posadas en el borde de arriba. */
function butterflyPerches(outline: Outline, height: number, rimY: number): Perch[] {
  const perches: Perch[] = [];
  const basis = (side: Vector3, body: Vector3, out: Vector3) =>
    new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(side, body, out));

  sampleEdge(outline, outline.length / 4, 0.004, 0.18).forEach((sample, index) => {
    const out = new Vector3(sample.nx, 0, sample.nz);
    const along = new Vector3(-sample.nz, 0, sample.nx);
    const tilt = (index % 2 === 0 ? 1 : -1) * (0.25 + 0.05 * index);
    const body = UP.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(along, Math.sin(tilt));
    perches.push({
      position: new Vector3(sample.x, height * (0.42 + 0.22 * ((index * 0.618) % 1)), sample.z),
      quaternion: basis(body.clone().cross(out), body, out),
      size: 0.072 + 0.012 * ((index * 0.53) % 1),
      open: [0.2, 0.55],
      phase: index * 1.7,
      delay: index / 6,
    });
  });

  sampleEdge(outline, outline.length / 2, -0.04, 0.62).forEach((sample, index) => {
    const out = new Vector3(sample.nx, 0, sample.nz);
    const along = new Vector3(-sample.nz, 0, sample.nx);
    const body = along.multiplyScalar(Math.cos(0.6)).addScaledVector(out, Math.sin(0.6));
    perches.push({
      position: new Vector3(sample.x, height + rimY, sample.z),
      quaternion: basis(body.clone().cross(UP), body, UP),
      size: 0.08,
      open: [0.55, 1.05],
      phase: 4 + index * 2.3,
      delay: (4 + index) / 6,
    });
  });
  return perches;
}

type ButterfliesProps = { outline: Outline; height: number; rimY: number; show: boolean; color: string; metallic: boolean };

export function Butterflies({ outline, height, rimY, show, color, metallic }: ButterfliesProps) {
  const { present, progress } = usePresence(show, 0.8);
  const perches = useMemo(() => butterflyPerches(outline, height, rimY), [outline, height, rimY]);
  if (!present) return null;
  return perches.map((perch, index) => (
    <Butterfly key={index} perch={perch} color={color} metallic={metallic} progress={progress} />
  ));
}

type ButterflyProps = { perch: Perch; color: string; metallic: boolean; progress: RefObject<number> };

function Butterfly({ perch, color, metallic, progress }: ButterflyProps) {
  const reduced = usePrefersReducedMotion();
  const pop = useRef<Group>(null);
  const left = useRef<Mesh>(null);
  const right = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    pop.current?.scale.setScalar(popScale(progress.current, perch.delay) * perch.size);
    const [closed, opened] = perch.open;
    const beat = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(clock.elapsedTime * 2.4 + perch.phase);
    const angle = closed + (opened - closed) * beat;
    if (left.current) left.current.rotation.y = angle;
    if (right.current) right.current.rotation.y = -angle;
  });

  const wing = (
    <meshStandardMaterial
      color={color}
      metalness={metallic ? 0.8 : 0}
      roughness={metallic ? 0.3 : 0.5}
      side={DoubleSide}
    />
  );
  return (
    <group position={perch.position} quaternion={perch.quaternion}>
      <group ref={pop}>
        <mesh ref={right} geometry={PIECES.wing} castShadow>
          {wing}
        </mesh>
        <mesh ref={left} geometry={PIECES.wing} scale-x={-1} castShadow>
          {wing}
        </mesh>
        <mesh geometry={PIECES.butterflyBody}>
          <meshStandardMaterial color="#5a4660" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Brillo dorado
// ---------------------------------------------------------------------------------------------

/** Destellos sueltos sobre la escarcha: se ven brillar al girar la torta. */
function flakePlacements(cap: Vector2[], height: number): Placement[] {
  const rand = random(123);
  const xs = cap.map((p) => p.x);
  const zs = cap.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  const reach = Math.max(maxX - minX, maxZ - minZ) / 2;
  const count = Math.round(90 * (maxX - minX) * (maxZ - minZ));
  const placements: Placement[] = [];
  for (let tries = 0; placements.length < count && tries < count * 4; tries++) {
    const x = minX + rand() * (maxX - minX);
    const z = minZ + rand() * (maxZ - minZ);
    if (!contains(cap, x, z)) continue;
    const rotation = new Quaternion().setFromEuler(new Euler(rand() * 6.3, rand() * 6.3, rand() * 6.3));
    const size = 0.006 + rand() * 0.006;
    placements.push({
      matrix: new Matrix4().compose(new Vector3(x, height + 0.004, z), rotation, new Vector3(size, size * 0.5, size)),
      delay: Math.min(1, Math.hypot(x, z) / reach),
    });
  }
  return placements;
}

type GlitterProps = { outline: Outline; height: number; inset: number; show: boolean };

/** La tapa cubierta de escarcha dorada, como la «torta brillo dorado» del catálogo. */
export function Glitter({ outline, height, inset, show }: GlitterProps) {
  const { present, progress } = usePresence(show, 0.9);
  const cap = useMemo(() => offsetPoints(outline, -inset), [outline, inset]);
  const geometry = useMemo(() => createCapGeometry(cap), [cap]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const texture = useMemo(() => (present ? createGlitterTexture() : null), [present]);
  useEffect(() => () => texture?.dispose(), [texture]);
  const flakes = useMemo(() => flakePlacements(cap, height), [cap, height]);

  const disc = useRef<Mesh>(null);
  useFrame(() => {
    const scale = popScale(progress.current, 0);
    disc.current?.scale.set(scale, 1, scale);
  });

  if (!present) return null;
  return (
    <>
      <mesh ref={disc} geometry={geometry} position-y={height + 0.002} receiveShadow>
        <meshStandardMaterial map={texture} metalness={0.85} roughness={0.42} />
      </mesh>
      <Instances geometry={PIECES.flake} placements={flakes} progress={progress} castShadow={false}>
        <meshStandardMaterial color="#f6dc8e" metalness={1} roughness={0.18} />
      </Instances>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Lazo
// ---------------------------------------------------------------------------------------------

const RIBBON_Y = 0.05;
const RIBBON_HEIGHT = 0.07;

/** Cinta de raso alrededor de la base, con el moño al frente. */
export function Ribbon({ outline, show, color }: { outline: Outline; show: boolean; color: string }) {
  const { present, progress } = usePresence(show, 0.7);
  const band = useMemo(() => createBandGeometry(outline, 0.005, -RIBBON_HEIGHT / 2, RIBBON_HEIGHT / 2), [outline]);
  useEffect(() => () => band.dispose(), [band]);

  const bow = useMemo(() => {
    const front = edgeToward(outline, 0, 1);
    const out = new Vector3(front.nx, 0, front.nz);
    return {
      position: new Vector3(front.x + front.nx * 0.012, RIBBON_Y, front.z + front.nz * 0.012),
      quaternion: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(UP.clone().cross(out), UP, out)),
    };
  }, [outline]);

  const bandMesh = useRef<Mesh>(null);
  const bowGroup = useRef<Group>(null);
  useFrame(() => {
    const value = progress.current;
    bandMesh.current?.scale.set(1, Math.min(1, value * 2), 1);
    bowGroup.current?.scale.setScalar(popScale(value, 1));
  });

  if (!present) return null;
  const satin = <meshStandardMaterial color={color} roughness={0.32} />;
  return (
    <>
      <mesh ref={bandMesh} geometry={band} position-y={RIBBON_Y} castShadow receiveShadow>
        {satin}
      </mesh>
      <group ref={bowGroup} position={bow.position} quaternion={bow.quaternion}>
        <mesh geometry={PIECES.bow.loop} position={[-0.046, 0.008, 0.004]} rotation-z={0.3} castShadow>
          {satin}
        </mesh>
        <mesh geometry={PIECES.bow.loop} position={[0.046, 0.008, 0.004]} rotation-z={-0.3} castShadow>
          {satin}
        </mesh>
        <mesh geometry={PIECES.bow.knot} position={[0, 0.002, 0.012]} scale={[0.02, 0.024, 0.014]} castShadow>
          {satin}
        </mesh>
        <mesh geometry={PIECES.bow.tail} position={[-0.008, -0.004, 0.008]} rotation-z={-0.4} castShadow>
          {satin}
        </mesh>
        <mesh geometry={PIECES.bow.tail} position={[0.008, -0.004, 0.008]} rotation-z={0.4} castShadow>
          {satin}
        </mesh>
      </group>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Topper y vela
// ---------------------------------------------------------------------------------------------

/** El acrílico tiene grosor: tres capas, la del medio más oscura, simulan el canto. */
const TOPPER_LAYERS = [
  [0, GOLD],
  [-0.0035, GOLD_DARK],
  [-0.007, GOLD],
] as const;

type SpotProps = { spot: { x: number; z: number } | null; top: number; scale: number; show: boolean };

/** Topper dorado «Happy Birthday», clavado atrás. */
export function Topper({ spot, top, scale, show }: SpotProps) {
  const { present, progress } = usePresence(show, 0.7);
  const kept = useKept(spot, isNull);
  const texture = useMemo(() => (present ? createTextTexture(512, 256) : null), [present]);
  useEffect(() => () => texture?.dispose(), [texture]);
  useEffect(() => {
    if (!texture) return;
    let current = true;
    void loadScriptFont("Happy Birthday").then((family) => {
      if (current) drawScript(texture, ["Happy", "Birthday"], { family, weight: 12, maxSize: 150 });
    });
    return () => {
      current = false;
    };
  }, [texture]);

  const group = useRef<Group>(null);
  useFrame(() => group.current?.scale.setScalar(popScale(progress.current, 0) * scale));

  if (!present || !kept) return null;
  const { width, height, lift, stickX } = TOPPER;
  const stick = lift + height * 0.35 + 0.04;
  return (
    <group position={[kept.x, top, kept.z]}>
      <group ref={group}>
        {TOPPER_LAYERS.map(([z, color]) => (
          <mesh key={z} position={[0, lift + height / 2, z]} castShadow>
            <planeGeometry args={[width, height]} />
            <meshStandardMaterial
              color={color}
              alphaMap={texture}
              alphaTest={0.5}
              metalness={0.9}
              roughness={0.28}
              side={DoubleSide}
            />
          </mesh>
        ))}
        {[-stickX, stickX].map((x) => (
          <mesh
            key={x}
            geometry={PIECES.stick}
            position={[x, stick / 2 - 0.04, -0.004]}
            scale={[0.005, stick, 0.005]}
            castShadow
          >
            <meshStandardMaterial color={GOLD} metalness={1} roughness={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const CANDLE_HEIGHT = 0.3;

/** Vela dorada alta, con la llama titilando. */
export function Candle({ spot, top, scale, show }: SpotProps) {
  const { present, progress } = usePresence(show, 0.6);
  const kept = useKept(spot, isNull);
  const reduced = usePrefersReducedMotion();
  const glowTexture = useMemo(() => (present ? createGlowTexture() : null), [present]);
  useEffect(() => () => glowTexture?.dispose(), [glowTexture]);

  const group = useRef<Group>(null);
  const flame = useRef<Mesh>(null);
  const glow = useRef<SpriteMaterial>(null);
  useFrame(({ clock }) => {
    group.current?.scale.setScalar(popScale(progress.current, 0) * scale);
    const t = clock.elapsedTime;
    const flicker = reduced ? 0 : 0.12 * Math.sin(t * 17) + 0.06 * Math.sin(t * 29 + 1);
    if (flame.current) {
      flame.current.scale.set(0.05 * (1 - flicker * 0.4), 0.065 * (1 + flicker), 0.05 * (1 - flicker * 0.4));
      flame.current.rotation.z = reduced ? 0 : 0.06 * Math.sin(t * 3.1);
    }
    if (glow.current) glow.current.opacity = 0.75 + flicker;
  });

  if (!present || !kept) return null;
  return (
    <group position={[kept.x, top, kept.z]}>
      <group ref={group}>
        <mesh geometry={PIECES.candle} scale={[0.13, CANDLE_HEIGHT, 0.13]} castShadow>
          <meshStandardMaterial color={GOLD} metalness={1} roughness={0.3} />
        </mesh>
        <mesh geometry={PIECES.stick} position={[0, CANDLE_HEIGHT + 0.007, 0]} scale={[0.0025, 0.014, 0.0025]}>
          <meshStandardMaterial color="#3b2a20" />
        </mesh>
        <mesh ref={flame} geometry={PIECES.flame} position={[0, CANDLE_HEIGHT + 0.01, 0]}>
          <meshBasicMaterial color="#ffd27a" toneMapped={false} />
        </mesh>
        <sprite position={[0, CANDLE_HEIGHT + 0.035, 0]} scale={0.17}>
          <spriteMaterial
            ref={glow}
            map={glowTexture}
            blending={AdditiveBlending}
            depthWrite={false}
            transparent
            toneMapped={false}
          />
        </sprite>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------------------------
// Mensaje
// ---------------------------------------------------------------------------------------------

type MessageProps = {
  spot: { x: number; z: number; width: number } | null;
  text: string;
  top: number;
  color: string;
};

/** El mensaje escrito con manga sobre la torta, en la letra script del sitio. */
export function Message({ spot, text, top, color }: MessageProps) {
  const { present, progress } = usePresence(text !== "", 0.5);
  const keptSpot = useKept(spot, isNull);
  const keptText = useKept(text, (value) => value === "");
  const texture = useMemo(() => (present ? createTextTexture(1024, 256) : null), [present]);
  useEffect(() => () => texture?.dispose(), [texture]);
  useEffect(() => {
    if (!texture) return;
    let current = true;
    void loadScriptFont(keptText).then((family) => {
      if (current) drawScript(texture, [keptText], { family, weight: 5, maxSize: 190 });
    });
    return () => {
      current = false;
    };
  }, [texture, keptText]);

  const plane = useRef<Mesh>(null);
  useFrame(() => plane.current?.scale.setScalar(Math.max(0.0001, popScale(progress.current, 0))));

  if (!present || !keptSpot) return null;
  return (
    <mesh ref={plane} position={[keptSpot.x, top + 0.004, keptSpot.z]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[keptSpot.width, keptSpot.width / 4]} />
      <meshStandardMaterial color={color} alphaMap={texture} transparent depthWrite={false} roughness={0.5} />
    </mesh>
  );
}
