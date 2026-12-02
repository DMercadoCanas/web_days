import type { MetadataRoute } from "next";
import { cakes } from "@/lib/catalog";
import { DESIGN_PATH } from "@/lib/configurator/design";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteUrl}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl}/tortas`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}${DESIGN_PATH}`, changeFrequency: "monthly", priority: 0.8 },
    ...cakes.map(
      (cake): MetadataRoute.Sitemap[number] => ({
        url: `${siteUrl}/tortas/${cake.slug}`,
        changeFrequency: "monthly",
        priority: 0.7,
        images: cake.photos.map((photo) => new URL(photo.src.src, siteUrl).href),
      }),
    ),
  ];
}
