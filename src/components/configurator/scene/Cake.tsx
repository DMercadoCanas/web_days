/**
 * La torta: plato, cuerpo, crema del borde y decoraciones, según el diseño del configurador.
 */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Color, type Group } from "three";
import { decorationColor, type Design } from "@/lib/configurator/design";
import { frostings, getOption, sizes, type DecorationId } from "@/lib/configurator/options";
import { usePrefersReducedMotion } from "../useReducedMotion";
import { Berries, Butterflies, Candle, Daisies, Glitter, Message, Pearls, Ribbon, Topper } from "./decorations";
import { makeOutline, outlineExtent, pieceScale, planTop } from "./geometry";
import {
  BEVEL,
  BOARD_HEIGHT,
  edgeMatrix,
  glitterInset,
  pearlPoints,
  pipingRows,
  rimHeight,
  type PipingRow,
} from "./layout";
import { createBodyGeometry } from "./meshes";
import { easeOutBack, usePresence } from "./motion";
import { Instances, PIECES, useFrostingMaterial, type Tone } from "./parts";
import { createShadowTexture } from "./textures";

/** La crema de chocolate es más brillante (ganache) que la de mantequilla. */
const roughnessOf = (frosting: string) => (frosting === "chocolate" ? 0.36 : 0.62);

export function Cake({ design }: { design: Design }) {
  const reduced = usePrefersReducedMotion();
  const size = getOption(sizes, design.size);
  const frosting = getOption(frostings, design.frosting);
  const has = (id: DecorationId) => design.decorations.includes(id);
  const colorOf = (id: DecorationId) => decorationColor(design, id)?.color ?? "#ffffff";

  const { shape, border } = design;
  const { radius, height } = size;
  const message = design.message.trim();
  const hasBorder = border !== "liso";
  const hasMessage = message !== "";
  const hasTopper = has("topper");
  const hasCandle = has("vela");
  const hasFlowers = has("margaritas");
  const hasBerries = has("fresas");
  const hasSprigs = has("florecitas");
  const hasRibbon = has("lazo");

  const outline = useMemo(() => makeOutline(shape, radius), [shape, radius]);
  const extent = useMemo(() => outlineExtent(outline), [outline]);
  const plan = useMemo(
    () =>
      planTop(outline, {
        shape,
        radius,
        hasBorder,
        hasMessage,
        hasTopper,
        hasCandle,
        flowers: hasFlowers,
        berries: hasBerries,
        sprigs: hasSprigs,
      }),
    [outline, shape, radius, hasBorder, hasMessage, hasTopper, hasCandle, hasFlowers, hasBerries, hasSprigs],
  );
  const piping = useMemo(() => pipingRows(outline, height), [outline, height]);
  const pearls = useMemo(() => pearlPoints(outline, height, border, piping), [outline, height, border, piping]);

  const body = useMemo(() => createBodyGeometry(outline, height, BEVEL), [outline, height]);
  useEffect(() => () => body.dispose(), [body]);

  // El color de la crema pasa suavemente al nuevo; el cuerpo y los bordes lo copian.
  const tone = useRef<Tone>({ color: new Color(frosting.color), roughness: roughnessOf(frosting.id) });
  const toneTarget = useMemo(() => new Color(frosting.color), [frosting.color]);
  const toneRoughness = roughnessOf(frosting.id);
  useFrame((_, delta) => {
    const k = reduced ? 1 : 1 - Math.exp(-delta * 7);
    tone.current.color.lerp(toneTarget, k);
    tone.current.roughness += (toneRoughness - tone.current.roughness) * k;
  });
  const bodyMaterial = useFrostingMaterial(tone);

  // Al cambiar forma, tamaño o borde, la torta rebota como gelatina; al llegar, crece de un salto.
  const cake = useRef<Group>(null);
  const spring = useRef({ key: `${shape}-${radius}-${border}`, offset: 0, speed: 0, appear: 0 });
  const springKey = `${shape}-${radius}-${border}`;
  useFrame((_, delta) => {
    const group = cake.current;
    if (!group) return;
    const s = spring.current;
    const dt = Math.min(delta, 1 / 30);
    if (s.key !== springKey) {
      s.key = springKey;
      if (!reduced) s.speed -= 2;
    }
    s.speed += (-170 * s.offset - 9 * s.speed) * dt;
    s.offset += s.speed * dt;
    s.appear = reduced ? 1 : Math.min(1, s.appear + dt * 1.6);
    const grow = easeOutBack(s.appear);
    group.scale.set(grow * (1 - s.offset * 0.5), grow * (1 + s.offset), grow * (1 - s.offset * 0.5));
  });

  const top = height;
  const scale = pieceScale(radius);
  const textColor = frosting.id === "chocolate" ? "#fbf1e1" : "#6b3f2a";

  return (
    <group>
      <Board extent={extent} />
      <group ref={cake} position-y={BOARD_HEIGHT}>
        <mesh geometry={body} castShadow receiveShadow>
          <meshStandardMaterial ref={bodyMaterial} />
        </mesh>

        <Piping row={piping.vintage.top} piece="shell" show={border === "vintage"} tone={tone} />
        <Piping row={piping.vintage.bottom} piece="shell" show={border === "vintage" && !hasRibbon} tone={tone} />
        <Piping row={piping.rosetones.top} piece="rosette" show={border === "rosetones"} tone={tone} />
        <Piping row={piping.rosetones.bottom} piece="rosette" show={border === "rosetones" && !hasRibbon} tone={tone} />

        <Glitter outline={outline} height={height} inset={glitterInset(border)} show={has("brillo")} />
        <Message spot={plan.message} text={message} top={top} color={textColor} />
        <Daisies items={plan.flowers} top={top} show={hasFlowers} color={colorOf("margaritas")} size={0.085} petals={12} />
        <Daisies items={plan.sprigs} top={top} show={hasSprigs} color="#fffdf8" size={0.04} petals={10} />
        <Berries items={plan.berries} top={top} show={hasBerries} />
        <Pearls pearls={pearls} show={has("perlas")} />
        <Butterflies
          outline={outline}
          height={height}
          rimY={rimHeight(border)}
          show={has("mariposas")}
          color={colorOf("mariposas")}
          metallic={decorationColor(design, "mariposas")?.id === "doradas"}
        />
        <Ribbon outline={outline} show={hasRibbon} color={colorOf("lazo")} />
        <Topper spot={plan.topper} top={top} scale={scale} show={hasTopper} />
        <Candle spot={plan.candle} top={top} scale={scale} show={hasCandle} />
      </group>
    </group>
  );
}

type PipingProps = { row: PipingRow; piece: "shell" | "rosette"; show: boolean; tone: RefObject<Tone> };

/** Una hilera de crema (conchitas o rosetas) que aparece dando la vuelta a la torta. */
function Piping({ row, piece, show, tone }: PipingProps) {
  const { present, progress } = usePresence(show, 0.8);
  const material = useFrostingMaterial(tone);
  const placements = useMemo(
    () => row.samples.map((sample) => ({ matrix: edgeMatrix(sample, row.y, row.size), delay: sample.t })),
    [row],
  );
  if (!present) return null;
  return (
    <Instances geometry={piece === "shell" ? PIECES.shell : PIECES.rosette} placements={placements} progress={progress}>
      <meshStandardMaterial ref={material} />
    </Instances>
  );
}

/** Plato redondo blanco y la sombra suave bajo él. */
function Board({ extent }: { extent: number }) {
  const radius = extent + 0.15;
  const geometry = useMemo(() => createBodyGeometry(makeOutline("redonda", radius), BOARD_HEIGHT, 0.016, 3), [radius]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const shadow = useMemo(() => createShadowTexture(), []);
  useEffect(() => () => shadow.dispose(), [shadow]);

  return (
    <>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial color="#fffdfa" roughness={0.3} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.002} scale={radius * 2.9}>
        <planeGeometry />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}
