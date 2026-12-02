import { external, whatsappUrl } from "@/lib/site";
import { ChatIcon } from "./icons";

/** Botón flotante de WhatsApp, solo en móvil y tablet (en escritorio está en el header). */
export function WhatsAppFab() {
  return (
    <a
      href={whatsappUrl()}
      {...external}
      aria-label="Escríbenos por WhatsApp"
      data-wa-fab=""
      className="fixed bottom-[calc(1rem_+_env(safe-area-inset-bottom))] right-4 z-40 grid size-14 place-items-center rounded-full bg-accent text-white shadow-float transition-colors hover:bg-accent-dark lg:hidden"
    >
      <ChatIcon className="size-6" />
    </a>
  );
}
