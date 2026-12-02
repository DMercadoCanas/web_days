"use client";

/**
 * Pasos del configurador, como pestañas: Forma, Sabor, Cobertura, Decoración, Mensaje y Resumen.
 * Todo se puede cambiar en cualquier orden y se ve al instante en la torta 3D.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowIcon } from "@/components/icons";
import { decorationColor, describeDesign, hasCustomSpots } from "@/lib/configurator/design";
import {
  borders,
  decorations,
  flavors,
  frostings,
  MESSAGE_MAX_LENGTH,
  messageIdeas,
  shapes,
  sizes,
  type Decoration,
  type ShapeId,
  type Swatch,
} from "@/lib/configurator/options";
import { estimatePrice, formatPrice, priceBreakdown, prices } from "@/lib/configurator/prices";
import { useDesignStore } from "@/lib/configurator/store";
import { cx } from "@/lib/cx";
import { buttonClass } from "@/lib/ui";
import {
  CheckIcon,
  DecorationStepIcon,
  FlavorStepIcon,
  FrostingStepIcon,
  LinkIcon,
  MessageStepIcon,
  MoveIcon,
  ResetIcon,
  ShapeStepIcon,
  SummaryStepIcon,
} from "./icons";
import { useDesignLink } from "./useDesignLink";

const STEPS = [
  { id: "forma", label: "Forma", Icon: ShapeStepIcon },
  { id: "sabor", label: "Sabor", Icon: FlavorStepIcon },
  { id: "cobertura", label: "Cobertura", Icon: FrostingStepIcon },
  { id: "decoracion", label: "Decoración", Icon: DecorationStepIcon },
  { id: "mensaje", label: "Mensaje", Icon: MessageStepIcon },
  { id: "resumen", label: "Resumen", Icon: SummaryStepIcon },
] as const;

type StepId = (typeof STEPS)[number]["id"];

const tabId = (id: StepId) => `paso-${id}-tab`;
const panelId = (id: StepId) => `paso-${id}`;
const stepIndex = (id: StepId) => STEPS.findIndex((step) => step.id === id);

export function DesignSteps() {
  const [active, setActive] = useState(0);
  const setArranging = useDesignStore((state) => state.setArranging);
  const bar = useRef<HTMLDivElement>(null);
  const panels = useRef<HTMLDivElement>(null);

  // Al salir de la página ya no se está en «Decoración».
  useEffect(() => () => setArranging(false), [setArranging]);

  function select(index: number, focusTab = false) {
    // Si el paso empezaría escondido bajo las pestañas (se cambió desde abajo de un paso largo),
    // la página salta a su comienzo, como al cambiar de página. Todos los pasos empiezan en el
    // mismo contenedor, así que se puede medir antes del cambio.
    const tabs = bar.current?.getBoundingClientRect();
    const content = panels.current?.getBoundingClientRect();
    if (tabs && content && content.top < tabs.bottom - 1) {
      window.scrollBy({ top: content.top - tabs.bottom, behavior: "instant" });
    }

    setActive(index);
    // En «Decoración», las piezas de encima de la torta se pueden arrastrar.
    setArranging(STEPS[index].id === "decoracion");
    const tab = document.getElementById(tabId(STEPS[index].id));
    if (focusTab) tab?.focus({ preventScroll: true });

    // En pantallas muy angostas las pestañas se deslizan: centra la elegida.
    const list = tab?.parentElement;
    if (tab && list && list.scrollWidth > list.clientWidth) {
      list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2 });
    }
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = STEPS.length - 1;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;
    event.preventDefault();
    select(next, true);
  }

  const edit = (id: StepId) => select(stepIndex(id), true);

  return (
    <div className="@container flex flex-col">
      {/* En el celular, las pestañas quedan pegadas bajo la torta; en escritorio, bajo el encabezado. */}
      <div
        ref={bar}
        className="sticky top-[calc(var(--header-h)_+_var(--stage-h))] z-10 -mx-gutter border-b border-line-soft bg-tint/95 backdrop-blur-md transition-[top] duration-300 lg:top-(--header-h) lg:mx-0 lg:border-0 lg:py-3"
      >
        <div
          role="tablist"
          aria-label="Pasos para diseñar tu torta"
          className="relative flex overflow-x-auto py-1 [scrollbar-width:none] lg:rounded-card lg:border lg:border-line-soft lg:bg-white lg:p-1.5 lg:shadow-card"
        >
          {STEPS.map((step, index) => {
            const selected = index === active;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                id={tabId(step.id)}
                aria-controls={panelId(step.id)}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(index)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                className={cx(
                  "group flex min-w-[3.6rem] flex-1 flex-col items-center gap-0.5 rounded-xl px-0.5 py-0.5 text-[11px] font-medium leading-tight transition-colors focus-visible:-outline-offset-3 sm:text-xs",
                  selected ? "text-accent-dark" : "text-muted hover:text-accent",
                )}
              >
                <span
                  className={cx(
                    "grid size-8 place-items-center rounded-full border-[1.5px] transition-[background-color,border-color,transform] duration-200 lg:size-9",
                    selected
                      ? "scale-105 border-accent bg-accent text-white shadow-sticker"
                      : "border-line bg-white group-hover:border-accent/60",
                  )}
                >
                  <step.Icon className="size-4 lg:size-[18px]" />
                </span>
                {step.label}
              </button>
            );
          })}
        </div>
      </div>

      <div ref={panels} className="pt-6 lg:pt-3">
        {STEPS.map((step, index) => (
          <div
            key={step.id}
            role="tabpanel"
            id={panelId(step.id)}
            aria-labelledby={tabId(step.id)}
            hidden={index !== active}
            className="flex flex-col gap-8"
          >
            <StepContent id={step.id} onEdit={edit} />
            <StepNav index={index} onSelect={select} />
          </div>
        ))}
      </div>
    </div>
  );
}

function StepContent({ id, onEdit }: { id: StepId; onEdit: (id: StepId) => void }) {
  switch (id) {
    case "forma":
      return <ShapeStep />;
    case "sabor":
      return <FlavorStep />;
    case "cobertura":
      return <FrostingStep />;
    case "decoracion":
      return <DecorationStep />;
    case "mensaje":
      return <MessageStep />;
    case "resumen":
      return <SummaryStep onEdit={onEdit} />;
  }
}

function StepNav({ index, onSelect }: { index: number; onSelect: (index: number, focusTab?: boolean) => void }) {
  const previous = index > 0 ? STEPS[index - 1] : null;
  const next = index < STEPS.length - 1 ? STEPS[index + 1] : null;

  return (
    <div className="flex items-center justify-between gap-3 border-t border-line-soft pt-5">
      {previous ? (
        <button
          type="button"
          onClick={() => onSelect(index - 1, true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full pr-2 text-[15px] font-medium text-muted transition-colors hover:text-accent"
        >
          <ArrowIcon className="size-4 rotate-180" />
          <span className="sr-only">Anterior: </span>
          {previous.label}
        </button>
      ) : (
        <span />
      )}
      {next ? (
        <button type="button" onClick={() => onSelect(index + 1, true)} className={buttonClass("outline", "md", "bg-white")}>
          Siguiente: {next.label}
          <ArrowIcon className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Pasos
// ---------------------------------------------------------------------------------------------

function ShapeStep() {
  const design = useDesignStore((state) => state.design);
  const setOption = useDesignStore((state) => state.setOption);

  return (
    <>
      <Group legend="Forma">
        <div className="grid grid-cols-2 gap-3">
          {shapes.map((shape) => (
            <Choice
              key={shape.id}
              name="forma"
              checked={design.shape === shape.id}
              onSelect={() => setOption("shape", shape.id)}
              className="flex-col items-center gap-2 py-5"
            >
              <ShapeSilhouette shape={shape.id} />
              <span className="font-semibold">{shape.label}</span>
            </Choice>
          ))}
        </div>
      </Group>

      <Group legend="Tamaño" note={prices.sample ? "Porciones y precios de ejemplo" : undefined}>
        <div className="grid grid-cols-2 gap-3">
          {sizes.map((size) => (
            <Choice
              key={size.id}
              name="tamano"
              checked={design.size === size.id}
              onSelect={() => setOption("size", size.id)}
              className="items-center gap-3 px-3 sm:px-4"
            >
              <SizeDot radius={size.radius} />
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold">{size.label}</span>
                <span className="text-[13px] leading-snug text-muted">{size.servings}</span>
                <span className="mt-1 text-sm font-semibold tabular-nums text-accent-dark">
                  {formatPrice(prices.sizes[size.id])}
                </span>
              </span>
            </Choice>
          ))}
        </div>
      </Group>
    </>
  );
}

function FlavorStep() {
  const flavor = useDesignStore((state) => state.design.flavor);
  const setOption = useDesignStore((state) => state.setOption);

  return (
    <Group legend="Sabor">
      <div className="grid gap-2.5 @md:grid-cols-2">
        {flavors.map((option) => {
          const extra = prices.flavors[option.id];
          return (
            <Choice
              key={option.id}
              name="sabor"
              checked={flavor === option.id}
              onSelect={() => setOption("flavor", option.id)}
              className="items-center gap-3 py-3.5"
            >
              <span
                aria-hidden="true"
                className="size-5 shrink-0 rounded-full shadow-[inset_0_0_0_2px_rgb(255_255_255/0.55)]"
                style={{ backgroundColor: option.color }}
              />
              <span className="min-w-0 flex-1 font-medium leading-snug">{option.label}</span>
              <span className="shrink-0 text-sm tabular-nums text-muted">
                {extra === 0 ? "Incluido" : `+${formatPrice(extra)}`}
              </span>
            </Choice>
          );
        })}
      </div>
      <p className="mt-4 text-[13px] leading-relaxed text-muted">
        El sabor va por dentro: en la vista 3D la torta se ve igual.
      </p>
    </Group>
  );
}

function FrostingStep() {
  const design = useDesignStore((state) => state.design);
  const setOption = useDesignStore((state) => state.setOption);

  return (
    <>
      <Group legend="Color de la crema">
        <div className="grid grid-cols-4 gap-2">
          {frostings.map((frosting) => (
            <SwatchChoice
              key={frosting.id}
              name="cobertura"
              swatch={frosting}
              checked={design.frosting === frosting.id}
              onSelect={() => setOption("frosting", frosting.id)}
              large
            />
          ))}
        </div>
      </Group>

      <Group legend="Borde">
        <div className="grid gap-2.5 @sm:grid-cols-3">
          {borders.map((border) => (
            <Choice
              key={border.id}
              name="borde"
              checked={design.border === border.id}
              onSelect={() => setOption("border", border.id)}
              className="flex-col gap-0.5"
            >
              <span className="font-semibold">{border.label}</span>
              <span className="text-[13px] leading-snug text-muted">{border.hint}</span>
            </Choice>
          ))}
        </div>
      </Group>
    </>
  );
}

function DecorationStep() {
  return (
    <Group legend="Decoración" note="Elige todas las que quieras">
      <ArrangeTip />
      <ul className="grid gap-3 @md:grid-cols-2">
        {decorations.map((decoration) => (
          <DecorationCard key={decoration.id} decoration={decoration} />
        ))}
      </ul>
    </Group>
  );
}

/** Cómo acomodar las piezas en la torta 3D y, si ya se movieron, cómo dejar que se acomoden solas. */
function ArrangeTip() {
  const arranged = useDesignStore((state) => hasCustomSpots(state.design));
  const autoArrange = useDesignStore((state) => state.autoArrange);

  return (
    <div className="mb-4 flex flex-col gap-1 rounded-2xl bg-lavender/70 px-4 py-3 text-sm leading-snug text-accent-dark">
      <p className="flex items-start gap-2.5">
        <MoveIcon className="mt-px size-[18px] shrink-0" />
        Las flores, las fresas, el topper y la vela se pueden mover: arrástralos sobre la torta a donde quieras.
      </p>
      {arranged ? (
        <button
          type="button"
          onClick={autoArrange}
          className="ml-7 inline-flex min-h-10 items-center gap-1.5 self-start font-medium text-accent underline-offset-4 transition-colors hover:text-accent-dark hover:underline"
        >
          <ResetIcon className="size-4" />
          Acomodar automáticamente
        </button>
      ) : null}
    </div>
  );
}

function DecorationCard({ decoration }: { decoration: Decoration }) {
  const design = useDesignStore((state) => state.design);
  const toggleDecoration = useDesignStore((state) => state.toggleDecoration);
  const setDecorationColor = useDesignStore((state) => state.setDecorationColor);

  const { id, label, hint } = decoration;
  const colors: readonly Swatch[] = decoration.colors;
  const active = design.decorations.includes(id);
  const current = decorationColor(design, id);

  return (
    <li
      className={cx(
        "flex flex-col gap-3 rounded-2xl border-[1.5px] p-4 transition-colors duration-200",
        active ? "border-accent bg-lavender" : "border-line-soft bg-white hover:border-line",
      )}
    >
      <label className="flex cursor-pointer items-start gap-3 rounded-lg has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-accent">
        <input type="checkbox" checked={active} onChange={() => toggleDecoration(id)} className="sr-only" />
        <span
          aria-hidden="true"
          className={cx(
            "mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border-[1.5px] transition-colors duration-200",
            active ? "border-accent bg-accent text-white" : "border-line bg-white",
          )}
        >
          {active ? <CheckIcon className="size-4 motion-safe:animate-pop" /> : null}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold leading-snug">{label}</span>
          <span className="text-[13px] leading-snug text-muted">{hint}</span>
        </span>
        <span className="shrink-0 text-sm font-medium tabular-nums text-accent-dark">
          +{formatPrice(prices.decorations[id])}
        </span>
      </label>

      {colors.length > 0 ? (
        <fieldset className="flex min-w-0 items-center gap-2 pl-8">
          <legend className="sr-only">Color de: {label.toLowerCase()}</legend>
          {colors.map((color) => (
            <SwatchChoice
              key={color.id}
              name={`color-${id}`}
              swatch={color}
              checked={active && current?.id === color.id}
              onSelect={() => setDecorationColor(id, color.id)}
            />
          ))}
          <span className="pl-1 text-[13px] text-muted">{active && current ? current.label : null}</span>
        </fieldset>
      ) : null}
    </li>
  );
}

function MessageStep() {
  const message = useDesignStore((state) => state.design.message);
  const setMessage = useDesignStore((state) => state.setMessage);
  const count = Array.from(message).length;

  return (
    <>
      <div className="flex flex-col gap-2">
        <label htmlFor="mensaje" className="font-semibold">
          Mensaje sobre la torta
        </label>
        <div className="relative">
          <input
            id="mensaje"
            type="text"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            maxLength={MESSAGE_MAX_LENGTH}
            placeholder="Feliz cumpleaños"
            autoComplete="off"
            enterKeyHint="done"
            aria-describedby="mensaje-ayuda"
            className="h-16 w-full rounded-2xl border-[1.5px] border-line bg-white pl-5 pr-16 font-script text-[30px] text-accent-dark transition-colors placeholder:text-lilac-text/60 hover:border-accent/60 focus:border-accent"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs tabular-nums text-muted"
          >
            {count}/{MESSAGE_MAX_LENGTH}
          </span>
        </div>
        <p id="mensaje-ayuda" className="text-[13px] leading-relaxed text-muted">
          Lo escribimos con crema, hasta {MESSAGE_MAX_LENGTH} letras. Si no quieres mensaje, déjalo vacío.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <p className="font-semibold">Ideas</p>
        <ul className="flex flex-wrap gap-2">
          {messageIdeas.map((idea) => (
            <li key={idea}>
              <button
                type="button"
                onClick={() => setMessage(idea)}
                className="min-h-10 rounded-full border-[1.5px] border-line bg-white px-4 text-sm font-medium transition-colors hover:border-accent hover:text-accent-dark"
              >
                {idea}
              </button>
            </li>
          ))}
        </ul>
        {message ? (
          <button
            type="button"
            onClick={() => setMessage("")}
            className="mt-1 inline-flex min-h-10 items-center self-start text-sm font-medium text-muted underline-offset-4 transition-colors hover:text-accent hover:underline"
          >
            Quitar el mensaje
          </button>
        ) : null}
      </div>
    </>
  );
}

/** Qué paso abre «Cambiar» en cada fila del resumen (ver describeDesign). */
const STEP_OF_ROW: Record<string, StepId> = {
  Forma: "forma",
  Tamaño: "forma",
  Sabor: "sabor",
  Cobertura: "cobertura",
  Decoración: "decoracion",
  Mensaje: "mensaje",
};

function SummaryStep({ onEdit }: { onEdit: (id: StepId) => void }) {
  const design = useDesignStore((state) => state.design);
  const reset = useDesignStore((state) => state.reset);
  const link = useDesignLink(design);
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  const [confirming, setConfirming] = useState(false);
  const timers = useRef({ copy: 0, confirm: 0 });

  useEffect(() => {
    const pending = timers.current;
    return () => {
      window.clearTimeout(pending.copy);
      window.clearTimeout(pending.confirm);
    };
  }, []);

  async function copyLink() {
    if (!link) return;
    window.clearTimeout(timers.current.copy);
    try {
      await navigator.clipboard.writeText(link);
      setCopy("copied");
      timers.current.copy = window.setTimeout(() => setCopy("idle"), 2500);
    } catch {
      setCopy("failed");
    }
  }

  // Borrar el diseño pide un segundo toque, por si fue sin querer.
  function startOver() {
    window.clearTimeout(timers.current.confirm);
    if (!confirming) {
      setConfirming(true);
      timers.current.confirm = window.setTimeout(() => setConfirming(false), 4000);
      return;
    }
    setConfirming(false);
    setCopy("idle");
    reset();
    onEdit("forma");
  }

  const lines = priceBreakdown(design);

  return (
    <>
      <div className="flex flex-col gap-3">
        <h2 className="font-semibold">Tu torta</h2>
        <dl className="divide-y divide-line-soft rounded-card border-[1.5px] border-line-soft bg-white px-4 sm:px-5">
          {describeDesign(design).map((row) => {
            const step = STEP_OF_ROW[row.term];
            return (
              <div key={row.term} className="flex items-baseline gap-3 py-3">
                <dt className="w-[5.5rem] shrink-0 text-sm text-muted">{row.term}</dt>
                <dd className="min-w-0 flex-1 text-[15px] font-medium leading-snug">{row.text}</dd>
                {step ? (
                  <button
                    type="button"
                    onClick={() => onEdit(step)}
                    className="shrink-0 text-sm font-medium text-accent underline-offset-4 hover:underline"
                  >
                    Cambiar<span className="sr-only"> {row.term.toLowerCase()}</span>
                  </button>
                ) : null}
              </div>
            );
          })}
        </dl>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="font-semibold">{prices.sample ? "Precio de ejemplo" : "Precio estimado"}</h2>
        <div className="rounded-card border-[1.5px] border-line-soft bg-white p-4 sm:p-5">
          <ul className="flex flex-col gap-1.5 text-sm">
            {lines.map((line) => (
              <li key={line.label} className="flex justify-between gap-4">
                <span className="text-muted">{line.label}</span>
                <span className="shrink-0 tabular-nums">{line.amount === 0 ? "Incluido" : formatPrice(line.amount)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between gap-4 border-t border-line-soft pt-3 font-semibold">
            <span>Total</span>
            <span className="tabular-nums text-accent-dark">{formatPrice(estimatePrice(design))}</span>
          </p>
        </div>
        <p className="text-[13px] leading-relaxed text-muted">
          {prices.sample ? "Ojo: son precios de ejemplo, todavía no son los reales. " : null}
          El precio final te lo confirmamos por WhatsApp, según la fecha y los detalles.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-[15px] leading-relaxed">
          Con <strong className="font-semibold">Pedir por WhatsApp</strong> nos llega este resumen con el enlace a tu
          torta en 3D. También puedes guardarlo o compartirlo:
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={copyLink}
            disabled={!link}
            className={buttonClass("outline", "md", "bg-white disabled:opacity-60")}
          >
            <LinkIcon className="size-[18px]" />
            {copy === "copied" ? "¡Enlace copiado!" : "Copiar enlace del diseño"}
          </button>
          <button
            type="button"
            onClick={startOver}
            className={cx(
              "inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-[15px] font-medium transition-colors",
              confirming ? "text-accent-dark" : "text-muted hover:text-accent",
            )}
          >
            <ResetIcon className="size-[18px]" />
            {confirming ? "Toca otra vez para borrar tu diseño" : "Empezar de nuevo"}
          </button>
        </div>
        {copy === "failed" && link ? (
          <label className="flex flex-col gap-1.5 text-sm">
            No pudimos copiarlo. Cópialo desde aquí:
            {/* Aparece tras tocar «Copiar»: recibe el foco ya seleccionado, listo para copiar. */}
            <input
              readOnly
              autoFocus
              value={link}
              onFocus={(event) => event.currentTarget.select()}
              className="min-h-11 w-full rounded-xl border-[1.5px] border-line bg-white px-3 text-sm"
            />
          </label>
        ) : null}
        <p aria-live="polite" className="sr-only">
          {copy === "copied" ? "Enlace copiado." : null}
          {confirming ? "Toca otra vez para borrar tu diseño." : null}
        </p>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Piezas
// ---------------------------------------------------------------------------------------------

function Group({ legend, note, children }: { legend: string; note?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 flex w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span className="font-semibold">{legend}</span>
        {note ? <span className="text-xs text-muted">{note}</span> : null}
      </legend>
      {children}
    </fieldset>
  );
}

const FOCUS_RING = "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent";

type ChoiceProps = {
  name: string;
  checked: boolean;
  onSelect: () => void;
  className?: string;
  children: ReactNode;
};

/** Tarjeta para elegir una opción del grupo (un radio de verdad, escondido). */
function Choice({ name, checked, onSelect, className, children }: ChoiceProps) {
  return (
    <label
      className={cx(
        "relative flex cursor-pointer rounded-2xl border-[1.5px] p-4 transition-[border-color,background-color,transform] duration-200 active:scale-[0.98]",
        FOCUS_RING,
        checked ? "border-accent bg-lavender" : "border-line-soft bg-white hover:border-line",
        className,
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="sr-only" />
      {children}
      {checked ? (
        <span
          aria-hidden="true"
          className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-accent text-white shadow-sticker motion-safe:animate-pop"
        >
          <CheckIcon className="size-3.5" />
        </span>
      ) : null}
    </label>
  );
}

type SwatchChoiceProps = {
  name: string;
  swatch: Swatch;
  checked: boolean;
  onSelect: () => void;
  /** Grande y con el nombre debajo; si no, un punto de color. */
  large?: boolean;
};

function SwatchChoice({ name, swatch, checked, onSelect, large = false }: SwatchChoiceProps) {
  return (
    <label
      title={large ? undefined : swatch.label}
      className={cx("flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl p-1", FOCUS_RING)}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="sr-only" />
      <span
        aria-hidden="true"
        className={cx(
          "rounded-full shadow-[inset_0_0_0_1px_rgb(46_39_51/0.14)] transition-transform duration-200",
          large ? "size-12 sm:size-14" : "size-8",
          checked ? "scale-105 ring-[3px] ring-accent ring-offset-2 ring-offset-white" : "hover:scale-105",
        )}
        style={{ backgroundColor: swatch.color }}
      />
      <span className={cx(large ? "text-sm" : "sr-only", checked ? "font-semibold text-accent-dark" : "text-muted")}>
        {swatch.label}
      </span>
    </label>
  );
}

function ShapeSilhouette({ shape }: { shape: ShapeId }) {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true" className="h-10 w-12 text-lilac" fill="currentColor">
      {shape === "corazon" ? (
        <path d="M24 37S4 25 4 12.5C4 7 8.3 3 13.5 3c4 0 7.7 2.2 10.5 5.6C26.8 5.2 30.5 3 34.5 3 39.7 3 44 7 44 12.5 44 25 24 37 24 37z" />
      ) : (
        <circle cx="24" cy="20" r="17" />
      )}
    </svg>
  );
}

/** Círculo del tamaño relativo de la torta: de la mini a la grande. */
function SizeDot({ radius }: { radius: number }) {
  const smallest = sizes[0].radius;
  const largest = sizes[sizes.length - 1].radius;
  const diameter = 14 + ((radius - smallest) / (largest - smallest)) * 20;
  return (
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center">
      <span className="rounded-full bg-lilac/80" style={{ width: diameter, height: diameter }} />
    </span>
  );
}
