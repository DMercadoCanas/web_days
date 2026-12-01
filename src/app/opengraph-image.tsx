import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { defaultShareImage } from "@/lib/seo";
import { site } from "@/lib/site";

// Los mismos datos que usan las páginas internas al compartir (src/lib/seo.ts).
export const alt = defaultShareImage.alt;
export const size = { width: defaultShareImage.width, height: defaultShareImage.height };
export const contentType = "image/png";

// Archivo local que no cambia entre peticiones: se lee una vez al cargar el módulo.
const heroPhoto = await readFile(join(process.cwd(), "src/assets/img/torta-corazon-arequipe.jpg"));
const heroSrc = `data:image/jpeg;base64,${heroPhoto.toString("base64")}`;

const subtitle = "Tortas personalizadas · Barranquilla y Soledad";
const pill = `Pedidos por WhatsApp · ${site.whatsapp.display}`;

/**
 * Descarga de Google Fonts solo los caracteres que se usan, en TTF (ImageResponse no lee woff2).
 * Si no hay red, devuelve null y la imagen sale con la fuente por defecto.
 */
async function loadGoogleFont(family: string, text: string): Promise<ArrayBuffer | null> {
  "use cache";
  cacheLife("max");
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(text)}`,
    ).then((res) => res.text());
    const fontUrl = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!fontUrl) return null;
    const res = await fetch(fontUrl);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

const fontSpecs = [
  { name: "Sacramento", family: "Sacramento", weight: 400, text: "Day’sendulzar" },
  { name: "Cormorant", family: "Cormorant+Garamond:wght@500", weight: 500, text: "Sonríe, hoy voy a tu día" },
  { name: "Cormorant", family: "Cormorant+Garamond:wght@600", weight: 600, text: "CAKES & BRUNCH" },
  { name: "Jost", family: "Jost:wght@500", weight: 500, text: subtitle + pill },
] as const;

export default async function OpengraphImage() {
  const loaded = await Promise.all(
    fontSpecs.map(async (spec) => ({ ...spec, data: await loadGoogleFont(spec.family, spec.text) })),
  );
  const fonts = loaded.flatMap(({ name, weight, data }) =>
    data ? [{ name, data, weight, style: "normal" as const }] : [],
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 84px 0 92px",
          background: "#F1E9F9",
          color: "#2E2733",
          fontFamily: "Jost",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 600 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", alignSelf: "flex-start" }}>
            <div style={{ fontFamily: "Sacramento", fontSize: 100, lineHeight: 1, color: "#9A7BCB" }}>Day’s</div>
            <div
              style={{
                display: "flex",
                marginTop: 2,
                paddingLeft: 7,
                fontFamily: "Cormorant",
                fontWeight: 600,
                fontSize: 22,
                letterSpacing: 7,
                color: "#5F5B63",
              }}
            >
              <span>CAKES &amp;</span>
              <span style={{ marginLeft: 12, color: "#1F7A84" }}>BRUNCH</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "baseline",
              marginTop: 40,
              fontFamily: "Cormorant",
              fontWeight: 500,
              fontSize: 66,
              lineHeight: 1.08,
            }}
          >
            <span style={{ marginRight: 18 }}>Sonríe, hoy voy a</span>
            <span style={{ marginRight: 18, fontFamily: "Sacramento", fontSize: 76, color: "#9A7BCB" }}>endulzar</span>
            <span>tu día</span>
          </div>

          <div style={{ marginTop: 22, fontSize: 26, color: "#5F5B63" }}>{subtitle}</div>

          <div style={{ display: "flex", marginTop: 36 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "14px 30px",
                borderRadius: 999,
                background: "#6E4F9E",
                color: "#FFFFFF",
                fontSize: 24,
                fontWeight: 500,
              }}
            >
              {pill}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            padding: 10,
            borderRadius: "195px 195px 38px 38px",
            background: "#FFFFFF",
            boxShadow: "0 24px 48px rgba(46, 39, 51, 0.16)",
          }}
        >
          <img
            src={heroSrc}
            alt=""
            width={370}
            height={480}
            style={{ objectFit: "cover", borderRadius: "185px 185px 28px 28px" }}
          />
        </div>
      </div>
    ),
    fonts.length ? { ...size, fonts } : size,
  );
}
