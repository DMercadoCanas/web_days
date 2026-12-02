/**
 * Texturas dibujadas en un <canvas>: no hay que descargar imágenes y el texto usa la misma
 * letra script del sitio (Sacramento).
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { random } from "./geometry";

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D no disponible");
  return { canvas, context };
}

/** `color`: la textura pinta colores (sRGB); si no, se usa como máscara (alphaMap). */
function toTexture(canvas: HTMLCanvasElement, color = true): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  if (color) texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Sombra suave bajo la base de la torta. */
export function createShadowTexture(): CanvasTexture {
  const { canvas, context } = makeCanvas(256, 256);
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, "rgba(58, 38, 84, 0.34)");
  gradient.addColorStop(0.5, "rgba(58, 38, 84, 0.16)");
  gradient.addColorStop(1, "rgba(58, 38, 84, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  return toTexture(canvas);
}

/** Halo de la llama de la vela. */
export function createGlowTexture(): CanvasTexture {
  const { canvas, context } = makeCanvas(128, 128);
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255, 214, 140, 0.9)");
  gradient.addColorStop(0.35, "rgba(255, 186, 90, 0.35)");
  gradient.addColorStop(1, "rgba(255, 170, 60, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return toTexture(canvas);
}

/** Escarcha dorada: miles de puntitos de tonos dorados. */
export function createGlitterTexture(): CanvasTexture {
  const size = 512;
  const { canvas, context } = makeCanvas(size, size);
  context.fillStyle = "#b98c2e";
  context.fillRect(0, 0, size, size);
  const rand = random(99);
  const tones = ["#f7e7a8", "#fff8dc", "#d9ac4b", "#a8761f", "#fffbe9", "#e8c56b"];
  for (let i = 0; i < 14000; i++) {
    context.fillStyle = tones[Math.floor(rand() * tones.length)];
    context.globalAlpha = 0.55 + rand() * 0.45;
    const dot = 1 + rand() * 2.2;
    context.fillRect(rand() * size, rand() * size, dot, dot);
  }
  context.globalAlpha = 1;
  const texture = toTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(1.6, 1.6);
  return texture;
}

/** Piel de fresa con semillitas, para una geometría de torno (u alrededor, v de la punta al tallo). */
export function createBerryTexture(): CanvasTexture {
  const { canvas, context } = makeCanvas(256, 256);
  const gradient = context.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#b3162b");
  gradient.addColorStop(0.6, "#d92a3c");
  gradient.addColorStop(1, "#ef5a4f");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  const rand = random(5);
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 12; col++) {
      const x = ((col + (row % 2) * 0.5) / 12) * 256 + (rand() - 0.5) * 6;
      const y = 22 + (row / 9) * 214 + (rand() - 0.5) * 6;
      context.fillStyle = "#f6d36a";
      context.beginPath();
      context.ellipse(x, y, 2.6, 4, 0, 0, Math.PI * 2);
      context.fill();
    }
  }
  return toTexture(canvas);
}

/**
 * Lienzo transparente para escribir texto en blanco con `drawScript`. Se usa como máscara
 * (alphaMap): el color lo pone el material, así cambiarlo no obliga a repintar.
 */
export function createTextTexture(width: number, height: number): CanvasTexture {
  const { canvas } = makeCanvas(width, height);
  return toTexture(canvas, false);
}

/**
 * Espera a que cargue la letra script del sitio (la que pone next/font en --font-sacramento) y
 * devuelve su familia para usarla en el canvas. Si no carga, queda la de respaldo.
 */
export async function loadScriptFont(sample: string): Promise<string> {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-sacramento").trim() || "cursive";
  try {
    await document.fonts.load(`64px ${family}`, sample);
  } catch {
    // Sigue con la fuente de respaldo.
  }
  return family;
}

type ScriptOptions = {
  family: string;
  /** Grosor del trazo, en píxeles del lienzo: engrosa la letra script (el topper es acrílico grueso). */
  weight: number;
  maxSize: number;
};

/** Escribe una o varias líneas centradas en la textura, achicando la letra hasta que quepan. */
export function drawScript(texture: CanvasTexture, lines: string[], options: ScriptOptions) {
  const canvas = texture.image as HTMLCanvasElement;
  const context = canvas.getContext("2d");
  if (!context) return;
  const { family } = options;

  let size = options.maxSize;
  const lineHeight = 0.92;
  const fits = () => {
    context.font = `${size}px ${family}`;
    const widest = Math.max(...lines.map((line) => context.measureText(line).width)) + options.weight;
    return widest <= canvas.width * 0.94 && size * lineHeight * lines.length <= canvas.height * 0.98;
  };
  while (size > 20 && !fits()) size -= 4;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.font = `${size}px ${family}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#ffffff";
  context.strokeStyle = "#ffffff";
  context.lineWidth = options.weight;
  context.lineJoin = "round";
  const top = canvas.height / 2 - ((lines.length - 1) * size * lineHeight) / 2;
  lines.forEach((line, index) => {
    const y = top + index * size * lineHeight;
    if (options.weight > 0) context.strokeText(line, canvas.width / 2, y);
    context.fillText(line, canvas.width / 2, y);
  });
  texture.needsUpdate = true;
}
