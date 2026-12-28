"use client";

import Image from "next/image";
import { Check, ExternalLink } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { ARMA_UNIT_URL, type ArmaUnitStatus } from "@/lib/arma-unit";

const primary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-colors hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-50";
const secondary =
  "inline-flex h-11 items-center justify-center rounded-full border border-foreground/20 px-5 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-50";

/** Estar en la unidad de Arma es obligatorio: mientras falte, el pedido queda arriba de todo. */
export function ArmaUnitCard({ initial, api }: { initial: ArmaUnitStatus; api: { backendBaseUrl: string; accessToken: string } }) {
  const [status, setStatus] = useState(initial);
  const [chosen, setChosen] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const run = async (path: string, opts?: Parameters<typeof apiRequest>[2]) => {
    setBusy(true);
    setMessage(null);
    try {
      const next = await apiRequest<ArmaUnitStatus>(`${api.backendBaseUrl}/arma-unit/me${path}`, api.accessToken, opts);
      setStatus(next);
      if (next.estado === "falta") setMessage("Todavía no te encontramos. Si ya entraste, elegí tu usuario en la lista.");
      if (next.estado === "sin-datos") setMessage("Arma Units no contestó. Probá de nuevo en un rato.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (status.estado === "dentro") {
    return (
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-foreground/85">
        <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
        <span>
          En la unidad de Arma como <span className="font-semibold text-foreground">{status.usuario}</span>
        </span>
        <a href={ARMA_UNIT_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
          Ver la unidad
        </a>
        {status.elegido ? (
          <button type="button" disabled={busy} onClick={() => run("", { method: "PUT", body: { id: null } })} className="cursor-pointer text-foreground/75 underline decoration-foreground/30 underline-offset-4 hover:text-foreground">
            No soy yo
          </button>
        ) : null}
      </p>
    );
  }

  const missing = status.estado === "falta";
  return (
    <section aria-labelledby="unidad-titulo" className={`rounded-2xl border bg-background/80 p-5 backdrop-blur sm:p-6 ${missing ? "border-leader" : "border-foreground/10"}`}>
      <div className="flex items-start gap-4">
        <Image src="/brand/logo.png" alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-full object-cover" />
        <div className="min-w-0 flex-1">
          <h2 id="unidad-titulo" className="text-lg font-semibold text-foreground">
            {missing ? "Te falta un paso obligatorio: unirte a la unidad de Arma" : "Unidad de Arma"}
          </h2>
          <p className="mt-1 max-w-prose text-sm leading-6 text-foreground/85">
            {missing
              ? "Todos los integrantes tienen que estar en la unidad oficial. Así llevás el escudo de la Compañía en el juego. Entrá con tu cuenta de Steam y tocá Join."
              : "Todos los integrantes tienen que estar en la unidad oficial. Ahora no podemos comprobar si ya estás."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={ARMA_UNIT_URL} target="_blank" rel="noopener noreferrer" className={primary}>
              Unirme a la unidad
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">(se abre en otra pestaña)</span>
            </a>
            <button type="button" className={secondary} disabled={busy} onClick={() => run("?refresh=1")}>
              {busy ? "Buscando…" : "Ya me uní"}
            </button>
          </div>
          {missing && status.libres.length ? (
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer rounded font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50">
                Ya estoy, pero con otro nombre
              </summary>
              <div className="mt-3 flex flex-wrap items-end gap-2">
                <label className="min-w-52 flex-1 font-medium text-foreground/85 sm:max-w-xs">
                  Mi usuario en Arma Units
                  <select
                    value={chosen}
                    onChange={(e) => setChosen(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
                  >
                    <option value="">Elegí</option>
                    {status.libres.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.username}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className={secondary} disabled={busy || !chosen} onClick={() => run("", { method: "PUT", body: { id: chosen } })}>
                  Soy este
                </button>
              </div>
            </details>
          ) : null}
          <p role="status" className="mt-3 text-sm font-semibold text-foreground empty:hidden">
            {message}
          </p>
        </div>
      </div>
    </section>
  );
}
