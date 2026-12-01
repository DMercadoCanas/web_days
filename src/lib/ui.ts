import { cx } from "./cx";

const variants = {
  primary: "bg-accent text-white hover:bg-accent-dark",
  outline: "border-[1.5px] border-line text-ink hover:border-accent hover:bg-tint",
  light: "bg-white text-accent-dark hover:bg-lavender",
} as const;

// El peso de la fuente va en el tamaño para que nunca choquen dos clases font-*.
const sizes = {
  md: "min-h-11 gap-2 px-[22px] text-[15px] font-medium",
  lg: "min-h-[52px] gap-2.5 px-7 text-base font-medium",
  xl: "min-h-14 gap-2.5 px-8 text-[17px] font-semibold",
} as const;

export function buttonClass(
  variant: keyof typeof variants = "primary",
  size: keyof typeof sizes = "md",
  className?: string,
): string {
  return cx(
    "inline-flex items-center justify-center rounded-full py-2 text-center leading-tight transition-colors duration-200 [&_svg]:shrink-0",
    variants[variant],
    sizes[size],
    className,
  );
}
