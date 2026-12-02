/**
 * Estado del configurador, compartido entre el panel de opciones y la escena 3D.
 */
import { create } from "zustand";
import { cleanMessage, defaultDesign, sortDecorations, type Design } from "./design";
import type { DecorationId } from "./options";

type DesignStore = {
  design: Design;
  setOption: <K extends "shape" | "size" | "flavor" | "frosting" | "border">(key: K, value: Design[K]) => void;
  toggleDecoration: (id: DecorationId) => void;
  /** Elegir un color también agrega la decoración si no estaba. */
  setDecorationColor: (id: DecorationId, color: string) => void;
  setMessage: (message: string) => void;
  load: (design: Design) => void;
  reset: () => void;
};

export const useDesignStore = create<DesignStore>()((set) => ({
  design: defaultDesign,
  setOption: (key, value) => set(({ design }) => ({ design: { ...design, [key]: value } })),
  toggleDecoration: (id) =>
    set(({ design }) => ({
      design: {
        ...design,
        decorations: design.decorations.includes(id)
          ? design.decorations.filter((item) => item !== id)
          : sortDecorations([...design.decorations, id]),
      },
    })),
  setDecorationColor: (id, color) =>
    set(({ design }) => ({
      design: {
        ...design,
        colors: { ...design.colors, [id]: color },
        decorations: sortDecorations([...design.decorations, id]),
      },
    })),
  setMessage: (message) => set(({ design }) => ({ design: { ...design, message: cleanMessage(message) } })),
  load: (design) => set({ design }),
  reset: () => set({ design: defaultDesign }),
}));
