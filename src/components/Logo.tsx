import { cx } from "@/lib/cx";

type LogoProps = {
  tone?: "light" | "dark";
  /** El tamaño se controla con text-[…]: el script usa 1em y la línea inferior escala con él. */
  className?: string;
};

/** Logotipo en texto. Cambiar por el archivo vectorial oficial cuando lo tengamos. */
export function Logo({ tone = "light", className }: LogoProps) {
  const dark = tone === "dark";

  return (
    <span className={cx("flex flex-col items-center leading-none", className)}>
      <span className={cx("font-script leading-[.95]", dark ? "text-lilac-soft" : "text-lilac")}>
        Day’s
      </span>
      <span
        className={cx(
          "pl-[.3em] font-serif text-[length:max(.2174em,9px)] font-semibold tracking-[.3em]",
          dark ? "text-footer-muted" : "text-gray-logo",
        )}
      >
        CAKES &amp; <span className={dark ? "text-teal-footer" : "text-teal-logo"}>BRUNCH</span>
      </span>
    </span>
  );
}
