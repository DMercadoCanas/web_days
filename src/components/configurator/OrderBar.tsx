"use client";

/**
 * Precio en vivo y botón para pedir. Va pegado abajo: en el celular, a lo ancho de la pantalla;
 * en escritorio, como tarjeta debajo de las opciones.
 */
import { useEffect, useRef, useState } from "react";
import { ChatIcon } from "@/components/icons";
import { designWhatsAppMessage } from "@/lib/configurator/design";
import { estimatePrice, formatPrice, prices } from "@/lib/configurator/prices";
import { useDesignStore } from "@/lib/configurator/store";
import { external, whatsappUrl } from "@/lib/site";
import { buttonClass } from "@/lib/ui";
import { useDesignLink } from "./useDesignLink";
import { usePrefersReducedMotion } from "./useReducedMotion";

const PRICE_LABEL = prices.sample ? "Precio de ejemplo" : "Precio estimado";

export function OrderBar() {
  const design = useDesignStore((state) => state.design);
  const link = useDesignLink(design);
  const price = estimatePrice(design);

  return (
    <div className="sticky bottom-0 z-[45] -mx-gutter mt-10 flex items-center justify-between gap-3 border-t border-line-soft bg-white/95 px-gutter pb-[calc(0.625rem_+_env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-8px_24px_rgb(46_39_51/0.08)] backdrop-blur-md lg:bottom-6 lg:mx-0 lg:mt-0 lg:gap-4 lg:rounded-card lg:border lg:py-4 lg:pl-6 lg:pr-4 lg:shadow-float">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-xs font-medium text-muted lg:text-sm">{PRICE_LABEL}</p>
        <p className="font-serif text-[26px] font-semibold leading-none text-accent-dark lg:text-[34px]">
          <AnimatedPrice value={price} />
        </p>
        <p className="sr-only" aria-live="polite">
          {PRICE_LABEL}: {formatPrice(price)}
        </p>
      </div>

      <a
        href={whatsappUrl(designWhatsAppMessage(design, link))}
        {...external}
        className={buttonClass("primary", "md", "shrink-0 whitespace-nowrap max-sm:px-4 lg:min-h-[52px] lg:text-base")}
      >
        <ChatIcon className="size-[18px]" />
        Pedir por WhatsApp
      </a>
    </div>
  );
}

/** Al cambiar, el precio cuenta hasta el nuevo valor y da un saltito (nada de eso con «reducir movimiento»). */
function AnimatedPrice({ value }: { value: number }) {
  const reduced = usePrefersReducedMotion();
  // React escribe el texto una sola vez; después lo actualiza la animación directamente.
  const [initial] = useState(value);
  const node = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);

  useEffect(() => {
    const element = node.current;
    const from = shown.current;
    if (!element || from === value) return;

    // En una pestaña oculta no corre requestAnimationFrame: el precio se pone de una.
    if (reduced || document.hidden) {
      shown.current = value;
      element.textContent = formatPrice(value);
      return;
    }

    element.animate([{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], {
      duration: 380,
      easing: "ease-out",
    });
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / 450);
      shown.current = from + (value - from) * (1 - (1 - t) ** 3);
      element.textContent = formatPrice(t < 1 ? Math.round(shown.current / 100) * 100 : value);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  return (
    // Cormorant trae cifras de estilo antiguo (el 1 parece una I): para un precio, mejor parejas.
    <span ref={node} aria-hidden="true" className="inline-block origin-left lining-nums tabular-nums">
      {formatPrice(initial)}
    </span>
  );
}
