"use client";

/**
 * Visor de la torta en 3D. three.js pesa bastante: se descarga solo en el navegador y solo en
 * esta página. Mientras llega (o si el navegador no puede mostrar 3D) se ve un aviso en su lugar.
 */
import dynamic from "next/dynamic";
import { Component, useState, type ReactNode } from "react";
import { hasCustomSpots } from "@/lib/configurator/design";
import { isMovable } from "@/lib/configurator/options";
import { useDesignStore } from "@/lib/configurator/store";
import { cx } from "@/lib/cx";
import { MoveIcon, RotateIcon } from "./icons";

const CakeScene = dynamic(() => import("./scene/CakeScene"), {
  ssr: false,
  loading: () => <StageNotice loading>Preparando tu torta…</StageNotice>,
});

export function CakeViewer() {
  const [turned, setTurned] = useState(false);
  // En «Decoración», el aviso enseña a mover las piezas hasta que el cliente mueve alguna.
  const arranging = useDesignStore((state) => state.arranging && state.design.decorations.some(isMovable));
  const arranged = useDesignStore((state) => hasCustomSpots(state.design));

  return (
    <div className="relative size-full" onPointerDown={() => setTurned(true)}>
      <SceneErrorBoundary
        fallback={
          <StageNotice>
            Tu navegador no pudo mostrar la torta en 3D. Igual puedes diseñarla y pedirla: el resumen tiene todo.
          </StageNotice>
        }
      >
        <CakeScene />
      </SceneErrorBoundary>

      <StageHint visible={!turned && !arranging}>
        <RotateIcon className="size-4" />
        Arrastra para girarla
      </StageHint>
      <StageHint visible={arranging && !arranged}>
        <MoveIcon className="size-4" />
        Arrastra las piezas a donde quieras
      </StageHint>
    </div>
  );
}

/** Aviso sobre la torta. Mientras se escribe el mensaje, la torta se encoge (Configurator) y el aviso la taparía. */
function StageHint({ visible, children }: { visible: boolean; children: ReactNode }) {
  return (
    <p
      aria-hidden="true"
      className={cx(
        "pointer-events-none absolute inset-x-0 bottom-3 mx-auto flex w-fit items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-xs font-medium text-accent-dark shadow-sticker transition-opacity duration-500 max-lg:group-has-[#mensaje:focus]/disena:opacity-0 lg:bottom-5",
        !visible && "opacity-0",
      )}
    >
      {children}
    </p>
  );
}

function StageNotice({ children, loading = false }: { children: ReactNode; loading?: boolean }) {
  return (
    <div className="grid size-full place-items-center p-6 text-center">
      <div className="flex max-w-[18rem] flex-col items-center gap-3">
        <svg
          viewBox="0 0 64 48"
          aria-hidden="true"
          className={cx("w-16 text-lilac", loading && "motion-safe:animate-pulse")}
          fill="currentColor"
        >
          <ellipse cx="32" cy="42" rx="28" ry="5" opacity=".35" />
          <path d="M10 22c0-4 9.8-7 22-7s22 3 22 7v16c0 3.3-9.8 6-22 6s-22-2.7-22-6z" opacity=".7" />
          <ellipse cx="32" cy="22" rx="22" ry="7" />
        </svg>
        <p className="text-sm leading-snug text-accent-dark">{children}</p>
      </div>
    </div>
  );
}

type BoundaryProps = { fallback: ReactNode; children: ReactNode };

/** Si la escena 3D falla (sin WebGL, por ejemplo), muestra el aviso en vez de romper la página. */
class SceneErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
