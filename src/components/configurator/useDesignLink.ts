import { useSyncExternalStore } from "react";
import { designPath, type Design } from "@/lib/configurator/design";

const subscribe = () => () => {};

/**
 * Enlace completo al diseño (https://…/disena-tu-torta#forma=…), con el dominio en que se abrió
 * la página. En el servidor no se conoce el dominio: devuelve null.
 */
export function useDesignLink(design: Design): string | null {
  const origin = useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => null,
  );
  return origin ? `${origin}${designPath(design)}` : null;
}
