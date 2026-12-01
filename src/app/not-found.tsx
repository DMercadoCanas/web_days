import Link from "next/link";
import { buttonClass } from "@/lib/ui";

export default function NotFound() {
  return (
    <section className="page-wrap flex min-h-[60vh] flex-col items-center justify-center gap-5 py-24 text-center">
      <p className="font-script text-[44px] leading-none text-lilac-text">ups…</p>
      <h1 className="font-serif text-[clamp(36px,5vw,56px)] font-medium leading-tight">No encontramos esta página</h1>
      <p className="max-w-md text-[17px] leading-relaxed text-muted">
        Puede que el enlace haya cambiado. Mira nuestras tortas en el catálogo o vuelve al inicio.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/tortas" className={buttonClass("primary", "lg")}>
          Ver el catálogo
        </Link>
        <Link href="/" className={buttonClass("outline", "lg")}>
          Volver al inicio
        </Link>
      </div>
    </section>
  );
}
