/**
 * Íconos del configurador: los de cada paso y los de los botones.
 */
import { Svg, type IconProps } from "@/components/icons";

/** Paso «Forma»: corazón en línea. */
export function ShapeStepIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 20.5S3 15 3 8.8C3 6.1 5.1 4 7.7 4c1.7 0 3.3.9 4.3 2.3C13 4.9 14.6 4 16.3 4 18.9 4 21 6.1 21 8.8 21 15 12 20.5 12 20.5z" />
    </Svg>
  );
}

/** Paso «Sabor»: cupcake. */
export function FlavorStepIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 12h14l-2 8H7z" />
      <path d="M12 12v8M9 12l.6 8M15 12l-.6 8" />
      <path d="M5 12c-1.4-2.1.2-4.6 2.4-4.3C8.2 5.2 10 4 12 4s3.8 1.2 4.6 3.7c2.2-.3 3.8 2.2 2.4 4.3" />
    </Svg>
  );
}

/** Paso «Cobertura»: gota de crema. */
export function FrostingStepIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3.5s6 6.2 6 10.5a6 6 0 0 1-12 0c0-4.3 6-10.5 6-10.5z" />
      <path d="M9.2 14.5a2.8 2.8 0 0 0 2.3 2.6" />
    </Svg>
  );
}

/** Paso «Decoración»: margarita. */
export function DecorationStepIcon(props: IconProps) {
  return (
    <Svg {...props}>
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="12" cy="6" rx="2.2" ry="3.3" transform={`rotate(${angle} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="2.3" />
    </Svg>
  );
}

/** Paso «Mensaje»: lápiz. */
export function MessageStepIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M16.4 3.6a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" />
      <path d="m14 6 3 3" />
    </Svg>
  );
}

/** Paso «Resumen»: recibo. */
export function SummaryStepIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </Svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg strokeWidth={2.4} {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Svg>
  );
}

/** Flecha que da la vuelta: «arrastra para girarla». */
export function RotateIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 12c0-2.2 4-4 9-4s9 1.8 9 4-4 4-9 4" />
      <path d="m9.5 13.5-2.5 2.5 2.5 2.5" />
    </Svg>
  );
}

/** Cruz de flechas: «arrastra las piezas para moverlas». */
export function MoveIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3v18M3 12h18" />
      <path d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
    </Svg>
  );
}

export function LinkIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </Svg>
  );
}

export function ResetIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.6" />
      <path d="M4 3.5v5.1h5.1" />
    </Svg>
  );
}
