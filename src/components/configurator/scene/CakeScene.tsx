"use client";

/**
 * Escena 3D del configurador: luces, cámara que gira sola y se puede arrastrar, y la torta.
 * Se carga solo en el navegador (ver CakeViewer).
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import { NeutralToneMapping, PMREMGenerator, Vector3, type DirectionalLight, type PerspectiveCamera } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { describeDesign } from "@/lib/configurator/design";
import { getOption, sizes } from "@/lib/configurator/options";
import { useDesignStore } from "@/lib/configurator/store";
import { usePrefersReducedMotion } from "../useReducedMotion";
import { Cake } from "./Cake";

const GL = { antialias: true, alpha: true, toneMapping: NeutralToneMapping, toneMappingExposure: 1.02 };
const CAMERA = { fov: 30, near: 0.1, far: 40, position: [0, 3, 5] as [number, number, number] };

export default function CakeScene() {
  const design = useDesignStore((state) => state.design);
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
      <CameraRig radius={getOption(sizes, design.size).radius} />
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

/**
 * Cámara: gira sola despacio (salvo con «reducir movimiento»), se arrastra para girar y se
 * acerca o aleja según el tamaño, para que la torta grande se vea más grande pero siempre entre.
 */
function CameraRig({ radius }: { radius: number }) {
  const get = useThree((state) => state.get);
  const reduced = usePrefersReducedMotion();
  const controls = useRef<OrbitControls | null>(null);
  const spin = useRef(!reduced);
  const framed = useRef(false);

  useEffect(() => {
    const { camera, gl } = get();
    camera.position.setFromSphericalCoords(5, 1.08, 0.5);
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
    spin.current = !reduced;
    if (controls.current) controls.current.autoRotate = !reduced;
  }, [reduced]);

  useFrame((state, delta) => {
    const orbit = controls.current;
    if (!orbit) return;
    const camera = state.camera as PerspectiveCamera;
    const aspect = state.size.width / Math.max(1, state.size.height);
    const halfFov = Math.atan(Math.tan(((camera.fov / 2) * Math.PI) / 180) * Math.min(1, aspect));
    const distance = (0.95 + 0.55 * radius) / Math.sin(halfFov);
    const targetY = 0.22 + 0.2 * radius;

    const k = framed.current && !reduced ? 1 - Math.exp(-delta * 4) : 1;
    framed.current = true;
    orbit.target.y += (targetY - orbit.target.y) * k;
    offset.copy(camera.position).sub(orbit.target);
    offset.setLength(offset.length() + (distance - offset.length()) * k);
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
