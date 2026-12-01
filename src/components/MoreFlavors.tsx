import { moreFlavors } from "@/lib/catalog";
import { cx } from "@/lib/cx";
import { external, waMessages, whatsappUrl } from "@/lib/site";

/** Sabores que aún no tienen ficha, con enlace para preguntar por más. */
export function MoreFlavors({ className }: { className?: string }) {
  return (
    <p className={cx("text-center text-[15px] text-muted", className)}>
      También: {moreFlavors.join(" · ")} ·{" "}
      <a
        href={whatsappUrl(waMessages.flavors)}
        {...external}
        className="text-accent underline underline-offset-4 transition-colors hover:text-accent-dark"
      >
        pregunta por más sabores
      </a>
    </p>
  );
}
