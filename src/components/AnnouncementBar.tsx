import { external, site, whatsappUrl } from "@/lib/site";

export function AnnouncementBar() {
  return (
    <div className="bg-lavender px-5 py-2.5 text-center text-sm leading-snug text-accent-dark">
      <p>
        <span>Domicilios a toda Barranquilla y Soledad</span>
        <span aria-hidden="true" className="mx-2 hidden sm:inline">
          ·
        </span>
        <span className="block sm:inline">
          Pedidos por WhatsApp al{" "}
          <a
            href={whatsappUrl()}
            {...external}
            className="font-medium underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent-dark"
          >
            {site.whatsapp.display}
          </a>
        </span>
      </p>
    </div>
  );
}
