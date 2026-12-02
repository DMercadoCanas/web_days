"use client";

/**
 * Escena 3D del configurador: luces, cámara que gira sola y se puede arrastrar, y la torta.
 * Se carga solo en el navegador (ver CakeViewer).
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import {
  NeutralToneMapping,
  PMREMGenerator,
  Spherical,
  Vector3,
  type DirectionalLight,
  type PerspectiveCamera,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { describeDesign } from "@/lib/configurator/design";
import { getOption, isMovable, sizes } from "@/lib/configurator/options";
import { useDesignStore } from "@/lib/configurator/store";
import { usePrefersReducedMotion } from "../useReducedMotion";
import { Cake } from "./Cake";

const GL = { antialias: true, alpha: true, toneMapping: NeutralToneMapping, toneMappingExposure: 1.02 };
const CAMERA = { fov: 30, near: 0.1, far: 40, position: [0, 3, 5] as [number, number, number] };

export default function CakeScene() {
  const design = useDesignStore((state) => state.design);
  // En «Decoración», con algo que acomodar, la cámara se queda quieta y mira más desde arriba.
  const arranging = useDesignStore((state) => state.arranging && state.design.decorations.some(isMovable));
  const label = `Vista 3D de tu torta. ${describeDesign(design)
    .map(({ term, text }) => `${term}: ${text}`)
    .join(". ")}.`;

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      gl={GL}
      camera={CAMERA}
      role="img"
      aria-label={label}
      fallback={<span>Tu navegador no puede mostrar la torta en 3D.</span>}
    >
      <Environment />
      <Lights />
      <Ground />
      <CameraRig radius={getOption(sizes, design.size).radius} arranging={arranging} />
      <Cake design={design} />
      <PauseOffscreen />
    </Canvas>
  );
}

/** Reflejos suaves de un cuarto iluminado: dan brillo al dorado y volumen a la crema. */
function Environment() {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { gl, scene } = get();
    const generator = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = generator.fromScene(room, 0.04);
    room.dispose();
    generator.dispose();
    scene.environment = target.texture;
    scene.environmentIntensity = 0.6;
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [get]);
  return null;
}

function Lights() {
  const key = useRef<DirectionalLight>(null);
  // La cámara de la sombra abarca solo la torta: así la sombra sale nítida.
  useLayoutEffect(() => {
    key.current?.shadow.camera.updateProjectionMatrix();
  }, []);
  return (
    <>
      <hemisphereLight args={["#fff8fc", "#dccbec", 0.85]} />
      <directionalLight
        ref={key}
        position={[2.4, 4.4, 3.2]}
        intensity={1.8}
        color="#fff6ee"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.015}
        shadow-camera-left={-1.9}
        shadow-camera-right={1.9}
        shadow-camera-top={1.9}
        shadow-camera-bottom={-1.9}
        shadow-camera-near={1}
        shadow-camera-far={12}
      />
      <directionalLight position={[-3.2, 2.2, -1.2]} intensity={0.55} color="#e8dcff" />
    </>
  );
}

/** Piso invisible que solo muestra la sombra de la torta. */
function Ground() {
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[10, 10]} />
      <shadowMaterial color="#3d2a57" opacity={0.14} />
    </mesh>
  );
}

const offset = new Vector3();
const spherical = new Spherical();

/** Ángulos de la cámara (ver three.js Spherical): desde arriba (phi) y alrededor (theta, 0 es el frente). */
type View = { phi: number; theta: number | null };
const VIEW = { phi: 1.08, theta: 0.5 };
/** Para acomodar las piezas: más desde arriba y casi de frente. */
const ARRANGE_VIEW = { phi: 0.8, theta: 0.15 };

/**
 * Cámara: gira sola despacio (salvo con «reducir movimiento» o mientras se acomodan las piezas),
 * se arrastra para girar y se acerca o aleja según el tamaño, para que la torta grande se vea más
 * grande pero siempre entre.
 */
function CameraRig({ radius, arranging }: { radius: number; arranging: boolean }) {
  const get = useThree((state) => state.get);
  const reduced = usePrefersReducedMotion();
  const controls = useRef<OrbitControls | null>(null);
  const spin = useRef(!reduced && !arranging);
  const framed = useRef(false);
  /** Adónde va la cámara sola al abrir o cerrar «Decoración». Si el cliente la gira, se queda donde la deje. */
  const aim = useRef<View | null>(null);

  useEffect(() => {
    const { camera, gl } = get();
    camera.position.setFromSphericalCoords(5, VIEW.phi, VIEW.theta);
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.target.set(0, 0.4, 0);
    orbit.enableZoom = false;
    orbit.enablePan = false;
    orbit.enableDamping = true;
    orbit.dampingFactor = 0.08;
    orbit.rotateSpeed = 0.6;
    orbit.minPolarAngle = 0.6;
    orbit.maxPolarAngle = 1.32;
    orbit.autoRotateSpeed = 2.2;
    orbit.autoRotate = spin.current;
    // En el celular, deslizar hacia arriba o abajo sigue moviendo la página.
    gl.domElement.style.touchAction = "pan-y";

    let resume = 0;
    const onStart = () => {
      window.clearTimeout(resume);
      orbit.autoRotate = false;
      aim.current = null;
    };
    const onEnd = () => {
      resume = window.setTimeout(() => {
        orbit.autoRotate = spin.current;
      }, 4000);
    };
    orbit.addEventListener("start", onStart);
    orbit.addEventListener("end", onEnd);
    controls.current = orbit;
    return () => {
      window.clearTimeout(resume);
      orbit.removeEventListener("start", onStart);
      orbit.removeEventListener("end", onEnd);
      orbit.dispose();
      controls.current = null;
    };
  }, [get]);

  useEffect(() => {
    spin.current = !reduced && !arranging;
    if (controls.current) controls.current.autoRotate = spin.current;
  }, [reduced, arranging]);

  useEffect(() => {
    aim.current = arranging ? ARRANGE_VIEW : { phi: VIEW.phi, theta: null };
  }, [arranging]);

  useFrame((state, delta) => {
    const orbit = controls.current;
    if (!orbit) return;
    const camera = state.camera as PerspectiveCamera;
    const aspect = state.size.width / Math.max(1, state.size.height);
    const halfFov = Math.atan(Math.tan(((camera.fov / 2) * Math.PI) / 180) * Math.min(1, aspect));
    // Al acomodar las piezas se acerca un poco, para que se vean más grandes y se agarren mejor.
    const distance = ((0.95 + 0.55 * radius) / Math.sin(halfFov)) * (arranging ? 0.92 : 1);
    const targetY = arranging ? 0.2 + 0.2 * radius : 0.22 + 0.2 * radius;

    const k = framed.current && !reduced ? 1 - Math.exp(-delta * 4) : 1;
    framed.current = true;
    orbit.target.y += (targetY - orbit.target.y) * k;
    offset.copy(camera.position).sub(orbit.target);
    offset.setLength(offset.length() + (distance - offset.length()) * k);

    // Vuela suave hacia la vista pedida, por el camino más corto.
    const view = aim.current;
    if (view) {
      spherical.setFromVector3(offset);
      const turn = reduced ? 1 : 1 - Math.exp(-delta * 3);
      const phi = view.phi - spherical.phi;
      const theta = view.theta === null ? 0 : Math.atan2(Math.sin(view.theta - spherical.theta), Math.cos(view.theta - spherical.theta));
      spherical.phi += phi * turn;
      spherical.theta += theta * turn;
      offset.setFromSpherical(spherical);
      if (Math.abs(phi) < 0.002 && Math.abs(theta) < 0.002) aim.current = null;
    }

    camera.position.copy(orbit.target).add(offset);
    orbit.update(delta);
  });
  return null;
}

/** Deja de dibujar cuando la escena no se ve (fuera de pantalla o en otra página). */
function PauseOffscreen() {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { gl, setFrameloop } = get();
    const observer = new IntersectionObserver(([entry]) => setFrameloop(entry.isIntersecting ? "always" : "never"));
    observer.observe(gl.domElement);
    return () => observer.disconnect();
  }, [get]);
  return null;
}
