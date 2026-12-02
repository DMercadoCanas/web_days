/**
 * Estado del configurador, compartido entre el panel de opciones y la escena 3D.
 */
import { create } from "zustand";
import { cleanMessage, defaultDesign, sortDecorations, type Design } from "./design";
import type { DecorationId } from "./options";

type DesignStore = {
  design: Design;
  /** El paso «Decoración» está abierto: las piezas de encima de la torta se pueden arrastrar. */
  arranging: boolean;
  setArranging: (arranging: boolean) => void;
  setOption: <K extends "shape" | "size" | "flavor" | "frosting" | "border">(key: K, value: Design[K]) => void;
  /** Quitar una decoración olvida también dónde se habían acomodado sus piezas. */
  toggleDecoration: (id: DecorationId) => void;
  /** Elegir un color también agrega la decoración si no estaba. */
  setDecorationColor: (id: DecorationId, color: string) => void;
  /** Guarda dónde quedó cada pieza después de mover una (ver Arranger). */
  arrange: (spots: Design["spots"]) => void;
  /** Olvida lo que acomodó el cliente: las piezas vuelven a acomodarse solas. */
  autoArrange: () => void;
  setMessage: (message: string) => void;
  load: (design: Design) => void;
  reset: () => void;
};

export const useDesignStore = create<DesignStore>()((set) => ({
  design: defaultDesign,
  arranging: false,
  setArranging: (arranging) => set({ arranging }),
  setOption: (key, value) => set(({ design }) => ({ design: { ...design, [key]: value } })),
  toggleDecoration: (id) =>
    set(({ design }) => {
      if (!design.decorations.includes(id)) {
        return { design: { ...design, decorations: sortDecorations([...design.decorations, id]) } };
      }
      const spots = Object.fromEntries(Object.entries(design.spots).filter(([key]) => key !== id));
      return { design: { ...design, decorations: design.decorations.filter((item) => item !== id), spots } };
    }),
  setDecorationColor: (id, color) =>
    set(({ design }) => ({
      design: {
        ...design,
        colors: { ...design.colors, [id]: color },
        decorations: sortDecorations([...design.decorations, id]),
      },
    })),
  arrange: (spots) => set(({ design }) => ({ design: { ...design, spots } })),
  autoArrange: () => set(({ design }) => ({ design: { ...design, spots: {} } })),
  setMessage: (message) => set(({ design }) => ({ design: { ...design, message: cleanMessage(message) } })),
  load: (design) => set({ design }),
  reset: () => set({ design: defaultDesign }),
}));
