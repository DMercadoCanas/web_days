# Day’s Cakes & Brunch: sitio web

Sitio de **Day’s Cakes & Brunch** (Barranquilla), con el diseño «Opción 1 · Lila Boutique»: página de inicio,
catálogo de tortas con una ficha por torta y un configurador 3D (`/disena-tu-torta`) para diseñar la torta, ver
el precio y pedirla por WhatsApp.
Por ahora es solo frontend: no usa base de datos y todos los pedidos llegan por WhatsApp.

## Tecnologías

- Next.js 16 (App Router, Cache Components), React 19 y TypeScript
- Tailwind CSS 4
- Fuentes con `next/font`: Cormorant Garamond, Jost y Sacramento
- Imágenes optimizadas con `next/image`
- Configurador 3D: three.js con React Three Fiber, y Zustand para el estado. La escena 3D se descarga aparte,
  solo al abrir el configurador.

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
  app/                layout, página de inicio, 404 y metadatos (ícono, imagen para compartir, robots, sitemap)
    tortas/           catálogo (/tortas) y ficha de cada torta (/tortas/[slug])
    disena-tu-torta/  configurador 3D
  components/         secciones de la página y piezas compartidas (tarjeta de torta, ruta de navegación…)
    configurator/     pasos con las opciones, barra del pedido y visor
      scene/          la torta 3D: forma, crema, decoraciones, luces y cámara
  lib/
    site.ts           datos del negocio, WhatsApp y mensajes prellenados
    catalog.ts        tortas del catálogo y textos de la ficha
    content.ts        resto del inicio: pasos, mini cakes, testimonios y fotos
    configurator/     opciones y precios del configurador, el diseño (enlace y mensaje) y su estado
    seo.ts            metadatos para compartir y datos estructurados
    ui.ts             estilos de los botones
  assets/img/         fotos que usa el sitio
```

## Dónde editar

- **Teléfono, redes y mensajes de WhatsApp:** `src/lib/site.ts`.
- **Tortas del catálogo:** `src/lib/catalog.ts`. Cada torta de la lista tiene su ficha en `/tortas/<slug>`, y las
  que llevan `featured: true` salen en «Las más pedidas» del inicio.
- **Mini cakes, precios, pasos, testimonios y fotos del inicio:** `src/lib/content.ts`.
- **Colores, fuentes y medidas:** el bloque `@theme` de `src/app/globals.css`.
- **Fotos:** reemplaza el archivo en `src/assets/img/` con el mismo nombre, o agrega uno nuevo e impórtalo en
  `catalog.ts` o `content.ts`.
- **Opciones del configurador** (formas, tamaños y porciones, sabores, coberturas, bordes, decoraciones y sus
  colores): `src/lib/configurator/options.ts`. Los `id` viajan en los enlaces de diseños ya compartidos: si
  cambias o quitas uno, esos enlaces abren con la opción por defecto en su lugar.
- **Precios del configurador:** `src/lib/configurator/prices.ts`.
- **Diseño con que «Personalízala en 3D» abre cada torta:** el campo `design` de la torta en `catalog.ts`.

### El configurador

El diseño completo va en el enlace (`/disena-tu-torta#forma=corazon&tamano=pequena&…`): se puede recargar o
compartir sin perderlo, y el mensaje de WhatsApp lo incluye para que el negocio vea la torta en 3D. No guarda
nada en un servidor.

La torta empieza redonda, blanca, sin borde ni decoración. En el paso **Decoración**, las flores, las fresas, el
topper y la vela se arrastran sobre la torta 3D (con el mouse o el dedo) y las vecinas se corren para hacerles
lugar. Dónde quedó cada pieza también viaja en el enlace (`pos=`); «Acomodar automáticamente» lo olvida y las
piezas vuelven a acomodarse solas. El arrastre está en `src/components/configurator/scene/arrange.tsx`, y el
reparto automático y el empuje entre piezas, en `scene/geometry.ts`.

### Agregar una torta

1. Guarda la foto en `src/assets/img/` e impórtala al inicio de `src/lib/catalog.ts`.
2. Copia un bloque de la lista `cakes` y cambia sus datos. El `slug` es el final de la URL (`/tortas/<slug>`):
   en minúsculas, sin tildes y con guiones.
3. Listo: el catálogo, la ficha y el sitemap se actualizan solos al compilar.

## Publicar en Netlify (plan gratis)

1. Sube el proyecto a un repositorio de GitHub.
2. En Netlify: **Add new site → Import an existing project** y elige el repositorio. Netlify reconoce Next.js y usa `npm run build`.
3. Con dominio propio, define la variable `NEXT_PUBLIC_SITE_URL` (por ejemplo `https://dayscakes.co`, con `https://` y sin `/` al final). Sin ella se usa la URL que asigna Netlify.

## Pendiente por confirmar con el negocio

- Logo en alta resolución o vectorial. El de Instagram mide 150 px, así que el logo del sitio está hecho con texto.
- Fotos en mejor resolución, sobre todo para las fichas, donde se ven grandes. Las actuales vienen de Instagram
  y miden entre 360 y 640 px de ancho.
- Precios. Solo se conoce «Mini cakes desde $20.000».
- **Precios y porciones del configurador: hoy son de ejemplo** (la página dice «Precio de ejemplo» y el mensaje
  de WhatsApp lo aclara). Con los reales, cámbialos en `prices.ts` y `options.ts` y pon `sample: false` en
  `prices.ts`.
- Si existe la línea de brunch y qué incluye.
- Anticipación para pedidos, métodos de pago y costo del domicilio.

## Próximas fases

1. Panel para la dueña (Payload CMS en `/admin`) con Postgres en Neon y fotos en Cloudflare R2, incluidos los
   precios del configurador.
2. Galería de pedidos entregados.
3. Calendario de entregas, programa de cliente fiel y diseños guardados en la cuenta del cliente (hoy se
   comparten por enlace).
