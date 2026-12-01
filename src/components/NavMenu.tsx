"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { CloseIcon, MenuIcon } from "./icons";

const DESKTOP_QUERY = "(min-width: 64rem)";

/**
 * En móvil muestra el botón de menú y despliega los enlaces bajo el header.
 * En escritorio (lg) los enlaces van en línea y el botón se oculta.
 */
export function NavMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const onBreakpoint = () => {
      if (desktop.matches) setOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    desktop.addEventListener("change", onBreakpoint);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      desktop.removeEventListener("change", onBreakpoint);
    };
  }, [open]);

  // Cierra el menú al elegir cualquier enlace (también con teclado).
  const closeOnLink = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("a")) setOpen(false);
  };

  return (
    <div ref={rootRef} className="flex items-center lg:flex-1">
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls="menu-principal"
        onClick={() => setOpen((value) => !value)}
        className="-mr-2 grid size-12 place-items-center rounded-full text-ink transition-colors hover:bg-lavender lg:hidden"
      >
        {open ? <CloseIcon className="size-6" /> : <MenuIcon className="size-6" />}
        <span className="sr-only">Menú</span>
      </button>

      <div
        id="menu-principal"
        onClick={closeOnLink}
        className={cx(
          open ? "flex" : "hidden",
          "absolute inset-x-0 top-full max-h-[calc(100dvh_-_4.5rem)] flex-col overflow-y-auto border-b border-line-soft bg-white px-gutter pb-6 pt-1 shadow-float",
          "lg:static lg:flex lg:max-h-none lg:flex-1 lg:flex-row lg:items-center lg:gap-8 lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0 lg:pl-8 lg:shadow-none",
        )}
      >
        {children}
      </div>
    </div>
  );
}
