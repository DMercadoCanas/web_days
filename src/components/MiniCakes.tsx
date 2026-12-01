import Image from "next/image";
import { minis } from "@/lib/content";
import { external, whatsappUrl } from "@/lib/site";

export function MiniCakes() {
  return (
    <section id="mini" aria-labelledby="mini-titulo" className="bg-lavender py-20 lg:py-[88px]">
      <div className="page-wrap flex flex-col gap-10">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div className="flex flex-col gap-3">
            <p className="font-script text-[36px] leading-none text-accent sm:text-[40px]">pequeños antojos</p>
            <h2 id="mini-titulo" className="font-serif text-[clamp(34px,3.6vw,52px)] font-medium leading-[1.05]">
              Mini cakes y postres de mesa
            </h2>
          </div>
          <p className="max-w-[420px] text-[17px] leading-relaxed text-accent-dark">
            Para regalar, compartir o armar la mesa dulce de tu evento.
          </p>
        </div>

        <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {minis.map((item) => (
            <li
              key={item.name}
              className="flex items-center gap-5 rounded-card bg-white p-6 shadow-card sm:p-7 md:last:col-span-2 xl:last:col-span-1"
            >
              <Image
                src={item.photo.src}
                alt={item.photo.alt}
                sizes="96px"
                className="size-20 shrink-0 rounded-full object-cover sm:size-24"
              />
              <div className="flex min-w-0 flex-col items-start gap-1.5">
                {item.badge ? (
                  <span className="rounded-full bg-mint px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[.12em] text-teal-ink">
                    {item.badge}
                  </span>
                ) : null}
                <h3 className="font-serif text-2xl font-semibold leading-tight">{item.name}</h3>
                <p className="text-[15px] leading-normal text-muted">{item.text}</p>
                {item.price ? <p className="font-semibold text-accent-dark">{item.price}</p> : null}
                {item.cta ? (
                  <a
                    href={whatsappUrl(item.cta.message)}
                    {...external}
                    className="inline-flex min-h-8 items-center gap-1 font-medium text-accent transition-colors hover:text-accent-dark"
                  >
                    {item.cta.label} <span aria-hidden="true">→</span>
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
