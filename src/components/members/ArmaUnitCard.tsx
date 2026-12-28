import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { ARMA_UNIT_URL } from "@/lib/arma-unit";

export function ArmaUnitCard() {
  return (
    <section aria-labelledby="unidad-titulo" className="flex flex-col rounded-2xl border border-foreground/10 bg-background/70 p-5 backdrop-blur">
      <h2 id="unidad-titulo" className="text-sm font-semibold text-foreground/80">
        Unidad en Arma 3
      </h2>
      <div className="mt-2 flex items-center gap-3">
        <Image src="/brand/logo.png" alt="" width={44} height={44} className="h-11 w-11 rounded-full object-cover" />
        <p className="text-sm text-foreground/80">Unite a la unidad oficial para llevar el escudo de la Compañía en el juego.</p>
      </div>
      <a
        href={ARMA_UNIT_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
      >
        Abrir en Arma Units
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="sr-only">(se abre en otra pestaña)</span>
      </a>
    </section>
  );
}
