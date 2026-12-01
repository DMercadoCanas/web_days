import type { Metadata } from "next";
import { ContactCta } from "@/components/ContactCta";
import { Customize } from "@/components/Customize";
import { FeaturedCakes } from "@/components/FeaturedCakes";
import { Hero } from "@/components/Hero";
import { InstagramStrip } from "@/components/InstagramStrip";
import { JsonLd } from "@/components/JsonLd";
import { MiniCakes } from "@/components/MiniCakes";
import { Testimonials } from "@/components/Testimonials";
import { heroPhotos } from "@/lib/content";
import { hasPublicUrl, site, siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// Datos estructurados para Google (negocio local).
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Bakery",
  name: site.name,
  description: site.description,
  slogan: site.tagline,
  telephone: site.whatsapp.international,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Barranquilla",
    addressRegion: "Atlántico",
    addressCountry: "CO",
  },
  areaServed: site.areas.map((name) => ({ "@type": "City", name })),
  sameAs: [site.instagram.url, site.tiktok.url],
  ...(hasPublicUrl ? { url: `${siteUrl}/`, image: new URL(heroPhotos.main.src.src, siteUrl).href } : {}),
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <Hero />
      <FeaturedCakes />
      <Customize />
      <MiniCakes />
      <Testimonials />
      <InstagramStrip />
      <ContactCta />
    </>
  );
}
