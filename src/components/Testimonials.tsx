import { testimonials } from "@/lib/content";
import { HeartIcon } from "./icons";
import { SectionHeading } from "./SectionHeading";

export function Testimonials() {
  return (
    <section id="opiniones" aria-labelledby="opiniones-titulo" className="bg-white py-20 lg:py-24">
      <div className="page-wrap flex flex-col gap-12">
        <SectionHeading id="opiniones-titulo" script="con amor" title="Lo que dicen en Instagram" />

        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((quote) => (
            <li key={quote} className="md:last:col-span-2 lg:last:col-span-1">
              <figure className="flex h-full flex-col gap-4 rounded-card bg-tint p-7 sm:p-8">
                <HeartIcon className="size-6 text-lilac" />
                <blockquote className="font-serif text-2xl font-medium italic leading-[1.35]">
                  <p>“{quote}”</p>
                </blockquote>
                <figcaption className="mt-auto text-sm text-muted">Comentario en Instagram</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
