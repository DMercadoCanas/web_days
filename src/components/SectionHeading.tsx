import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

type SectionHeadingProps = {
  id: string;
  script: string;
  title: ReactNode;
  intro?: ReactNode;
  align?: "center" | "start";
  /** h1 cuando el encabezado es el título de la página. */
  as?: "h1" | "h2";
  className?: string;
};

/** Palabra en script + título en Cormorant + párrafo opcional. */
export function SectionHeading({
  id,
  script,
  title,
  intro,
  align = "center",
  as: Heading = "h2",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cx(
        "flex flex-col gap-3",
        align === "center" && "mx-auto max-w-[44rem] items-center text-center",
        className,
      )}
    >
      <p className="font-script text-[36px] leading-none text-lilac-text sm:text-[40px]">{script}</p>
      <Heading
        id={id}
        className={cx(
          "font-serif font-medium leading-[1.05]",
          Heading === "h1" ? "text-[clamp(40px,5vw,68px)]" : "text-[clamp(34px,4vw,56px)]",
        )}
      >
        {title}
      </Heading>
      {intro ? <p className="max-w-[560px] text-[17px] leading-relaxed text-muted">{intro}</p> : null}
    </div>
  );
}
