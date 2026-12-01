# Day’s Cakes & Brunch: sitio web

Landing de **Day’s Cakes & Brunch** (Barranquilla), con el diseño «Opción 1 · Lila Boutique».
Por ahora es solo frontend: no usa base de datos y todos los pedidos llegan por WhatsApp.

## Tecnologías

- Next.js 16 (App Router, Cache Components), React 19 y TypeScript
- Tailwind CSS 4
- Fuentes con `next/font`: Cormorant Garamond, Jost y Sacramento
- Imágenes optimizadas con `next/image`

## Cómo correrlo

Requiere Node.js 20.9 o superior.

```bash
git clone https://github.com/DMercadoCanas/web_days.git
cd web_days
npm install
npm run dev
```

Luego abre http://localhost:3000.

| Comando         | Qué hace                         |
| --------------- | -------------------------------- |
| `npm run dev`   | Servidor de desarrollo           |
| `npm run build` | Compila la versión de producción |
| `npm run start` | Sirve la versión compilada       |
| `npm run lint`  | Revisa el código con ESLint      |

## Estructura

```
src/
  app/          layout, página de inicio, 404 y metadatos (ícono, imagen para compartir, robots, sitemap)
  components/   un componente por sección de la página
  lib/
    site.ts     datos del negocio, WhatsApp y mensajes prellenados
    content.ts  tortas, pasos, mini cakes, testimonios y fotos
    ui.ts       estilos de los botones
  assets/img/   fotos que usa el sitio
```

## Dónde editar

- **Teléfono, redes y mensajes de WhatsApp:** `src/lib/site.ts`.
- **Tortas, precios, pasos, testimonios y fotos:** `src/lib/content.ts`.
- **Colores, fuentes y medidas:** el bloque `@theme` de `src/app/globals.css`.
- **Fotos:** reemplaza el archivo en `src/assets/img/` con el mismo nombre, o agrega uno nuevo e impórtalo en `content.ts`.

## Publicar en Netlify (plan gratis)

1. Sube el proyecto a un repositorio de GitHub.
2. En Netlify: **Add new site → Import an existing project** y elige el repositorio. Netlify reconoce Next.js y usa `npm run build`.
3. Con dominio propio, define la variable `NEXT_PUBLIC_SITE_URL` (por ejemplo `https://dayscakes.co`, con `https://` y sin `/` al final). Sin ella se usa la URL que asigna Netlify.

## Pendiente por confirmar con el negocio

- Logo en alta resolución o vectorial. El de Instagram mide 150 px, así que el logo del sitio está hecho con texto.
- Fotos en mejor resolución. Las actuales vienen de Instagram (480 a 640 px).
- Precios. Solo se conoce «Mini cakes desde $20.000».
- Si existe la línea de brunch y qué incluye.
- Anticipación para pedidos, métodos de pago y costo del domicilio.

## Próximas fases

1. Panel para la dueña (Payload CMS en `/admin`) con Postgres en Neon y fotos en Cloudflare R2.
2. Catálogo con ficha por torta y galería de pedidos entregados.
3. Configurador 3D de tortas (React Three Fiber y Zustand) con precio en vivo y resumen por WhatsApp.
4. Calendario de entregas, guardar y compartir diseños, y programa de cliente fiel.
