import Link from "next/link";
import type { Crumb } from "@/lib/seo";

/** Ruta de navegación (Inicio / Tortas / …). El paso sin `href` es la página actual. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Ruta de navegación">
      <ol className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center gap-2">
            {index > 0 ? (
              <span aria-hidden="true" className="text-line">
                /
              </span>
            ) : null}
            {item.href ? (
              <Link
                href={item.href}
                className="py-1 underline-offset-4 transition-colors hover:text-accent hover:underline"
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="py-1 font-medium text-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
