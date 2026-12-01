import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost, Sacramento } from "next/font/google";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { baseOpenGraph } from "@/lib/seo";
import { site, siteUrl } from "@/lib/site";
import "./globals.css";

// Cormorant Garamond y Jost son fuentes variables: un archivo cubre todos los pesos.
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  variable: "--font-jost",
  display: "swap",
});

const sacramento = Sacramento({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-sacramento",
  display: "swap",
});

const title = "Day’s Cakes & Brunch · Tortas personalizadas en Barranquilla";
const shareDescription =
  "Sonríe, hoy voy a endulzar tu día. Tortas hechas a mano con domicilio en Barranquilla y Soledad.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  // Las páginas internas arman sus propios bloques con pageMetadata() (src/lib/seo.ts).
  openGraph: { ...baseOpenGraph, title, description: shareDescription },
  twitter: { card: "summary_large_image", title, description: shareDescription },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#f1e9f9",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-CO"
      data-scroll-behavior="smooth"
      className={`${cormorant.variable} ${jost.variable} ${sacramento.variable}`}
    >
      <body>
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-5 focus:py-3 focus:font-medium focus:text-accent-dark focus:shadow-float"
        >
          Saltar al contenido
        </a>
        <AnnouncementBar />
        <SiteHeader />
        <main id="contenido" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
        <WhatsAppFab />
      </body>
    </html>
  );
}
