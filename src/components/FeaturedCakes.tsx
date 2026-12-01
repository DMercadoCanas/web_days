import Link from "next/link";
import { featuredCakes } from "@/lib/catalog";
import { buttonClass } from "@/lib/ui";
import { CakeCard, FOUR_COLUMN_SIZES } from "./CakeCard";
import { ArrowIcon } from "./icons";
import { MoreFlavors } from "./MoreFlavors";
import { SectionHeading } from "./SectionHeading";

export function FeaturedCakes() {
  return (
    <section id="tortas" aria-labelledby="tortas-titulo" className="bg-tint py-20 lg:py-24">
      <div className="page-wrap flex flex-col gap-12">
        <SectionHeading
          id="tortas-titulo"
          script="favoritas"
          title="Las más pedidas"
          intro="Las tortas que más nos piden en Instagram. Todas se pueden personalizar con tu mensaje, flores o toppers."
        />

        <ul className="grid gap-6 min-[560px]:grid-cols-2 lg:grid-cols-4">
          {featuredCakes.map((cake) => (
            <li key={cake.slug}>
              <CakeCard cake={cake} sizes={FOUR_COLUMN_SIZES} />
            </li>
          ))}
        </ul>

        <div className="flex flex-col items-center gap-5">
          <Link href="/tortas" className={buttonClass("outline", "lg", "bg-white")}>
            Ver todo el catálogo
            <ArrowIcon className="size-[18px]" />
          </Link>
          <MoreFlavors />
        </div>
      </div>
    </section>
  );
}
