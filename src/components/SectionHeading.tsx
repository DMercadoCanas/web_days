import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

type SectionHeadingProps = {
  id: string;
  script: string;
  title: ReactNode;
  intro?: ReactNode;
  align?: "center" | "start";
  className?: string;
};

/** Palabra en script + título en Cormorant + párrafo opcional. */
export function SectionHeading({ id, script, title, intro, align = "center", className }: SectionHeadingProps) {
  return (
    <div
      className={cx(
        "flex flex-col gap-3",
        align === "center" && "mx-auto max-w-[44rem] items-center text-center",
        className,
      )}
    >
      <p className="font-script text-[36px] leading-none text-lilac-text sm:text-[40px]">{script}</p>
      <h2 id={id} className="font-serif text-[clamp(34px,4vw,56px)] font-medium leading-[1.05]">
        {title}
      </h2>
      {intro ? <p className="max-w-[560px] text-[17px] leading-relaxed text-muted">{intro}</p> : null}
    </div>
  );
}
