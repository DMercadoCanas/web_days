"use client";

/**
 * Configurador 3D (/disena-tu-torta): la torta, los pasos con las opciones y la barra del pedido.
 *
 * El diseño vive en el enlace (#forma=corazon&…): se puede recargar, compartir o volver atrás sin
 * perderlo, y el negocio lo abre desde el mensaje de WhatsApp.
 */
import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { decodeDesign, defaultDesign, encodeDesign } from "@/lib/configurator/design";
import { useDesignStore } from "@/lib/configurator/store";
import { CakeViewer } from "./CakeViewer";
import { DesignSteps } from "./DesignSteps";
import { OrderBar } from "./OrderBar";

const DEFAULT_HASH = encodeDesign(defaultDesign);

/**
 * `intro` es el encabezado de la página (migas y título): en el celular va arriba de la torta y
 * en escritorio, sobre las opciones.
 *
 * --header-h es el alto del header pegajoso (SiteHeader): si cambia, hay que cambiarlo aquí.
 * --stage-h es el alto de la torta en el celular; se encoge mientras se escribe el mensaje para
 * que el teclado no tape el campo. overflow-anchor: none evita que Chrome compense ese cambio
 * moviendo la página, con lo que la torta se despegaría del header.
 */
export function Configurator({ intro }: { intro: ReactNode }) {
  useDesignInUrl();
  useConfiguratorFlag();

  return (
    <div className="group/disena flex flex-col [overflow-anchor:none] [--header-h:69px] [--stage-h:clamp(12rem,34svh,22rem)] max-lg:has-[#mensaje:focus]:[--stage-h:9.5rem] lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:[--header-h:83px] xl:gap-x-16">
      <div className="pb-6 lg:col-start-2 lg:row-start-1 lg:pb-4">{intro}</div>

      <div className="cake-stage sticky top-(--header-h) z-20 -mx-gutter h-(--stage-h) transition-[height] duration-300 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:top-[calc(var(--header-h)_+_1.5rem)] lg:mx-0 lg:h-[min(calc(100svh_-_var(--header-h)_-_3rem),48rem)] lg:self-start lg:overflow-hidden lg:rounded-[2rem] lg:shadow-card">
        <CakeViewer />
      </div>

      {/* En el celular estos dos son hijos directos de la columna (contents); en escritorio, la columna derecha. */}
      <div className="contents lg:col-start-2 lg:row-start-2 lg:flex lg:flex-col lg:gap-8">
        <DesignSteps />
        <OrderBar />
      </div>
    </div>
  );
}

/** Lee el diseño del enlace al entrar (y si alguien cambia el #) y lo escribe al cambiar algo. */
function useDesignInUrl() {
  useEffect(() => {
    const { load } = useDesignStore.getState();
    const read = () => {
      const design = decodeDesign(window.location.hash);
      if (design) load(design);
    };
    read();
    window.addEventListener("hashchange", read);

    // replaceState no crea entradas nuevas en el historial: «Atrás» sigue saliendo de la página.
    let timer = 0;
    const unsubscribe = useDesignStore.subscribe(({ design }) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const hash = `#${encodeDesign(design)}`;
        const { pathname, search } = window.location;
        // El diseño de entrada no necesita enlace propio: la dirección queda limpia.
        const next = hash === `#${DEFAULT_HASH}` ? `${pathname}${search}` : `${pathname}${search}${hash}`;
        if (next !== `${pathname}${search}${window.location.hash}`) {
          window.history.replaceState(window.history.state, "", next);
        }
      }, 250);
    });

    return () => {
      window.removeEventListener("hashchange", read);
      unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);
}

/**
 * Marca la página mientras el configurador está abierto: globals.css esconde entonces el botón
 * flotante de WhatsApp, que taparía la barra del pedido.
 */
function useConfiguratorFlag() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.configurator = "";
    return () => {
      delete root.dataset.configurator;
    };
  }, []);
}
