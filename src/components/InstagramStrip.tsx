import Image from "next/image";
import { instagramGrid } from "@/lib/content";
import { external, site } from "@/lib/site";

export function InstagramStrip() {
  return (
    <section aria-labelledby="instagram-titulo" className="bg-white">
      <div className="page-wrap flex flex-wrap items-end justify-between gap-x-8 gap-y-2 pb-7">
        <h2 id="instagram-titulo" className="font-serif text-[clamp(28px,3vw,34px)] font-medium leading-tight">
          Síguenos en{" "}
          <a
            href={site.instagram.url}
            {...external}
            className="text-accent underline decoration-line underline-offset-4 transition-colors hover:text-accent-dark hover:decoration-accent-dark"
          >
            {site.instagram.handle}
          </a>
        </h2>
        <p className="text-[15px] text-muted">Más tortas, videos y novedades en Instagram y TikTok</p>
      </div>

      {/* Mosaico decorativo: el enlace accesible es el del título. */}
      <a
        href={site.instagram.url}
        {...external}
        tabIndex={-1}
        aria-hidden="true"
        className="grid grid-cols-3 lg:grid-cols-6"
      >
        {instagramGrid.map((photo) => (
          <Image
            key={photo.src}
            src={photo}
            alt=""
            sizes="(min-width: 1024px) 17vw, 34vw"
            placeholder="blur"
            className="aspect-square w-full object-cover transition-opacity duration-200 hover:opacity-85"
          />
        ))}
      </a>
    </section>
  );
}
