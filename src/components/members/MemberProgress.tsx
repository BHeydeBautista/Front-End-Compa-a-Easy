"use client";

import { useState, type FormEvent } from "react";

export type MemberProgressData = {
  situacion?: string | null;
  escuadra?: string | null;
  ingreso?: string | null;
  ultimoAscenso?: string | null;
  ultimaAsistencia?: string | null;
  asistenciasGrado?: number | null;
  asistenciasNecesarias?: number | null;
  cumpleTiempo?: string | null;
  estadoAscenso?: string | null;
  proximoGrado?: string | null;
  requisito?: string | null;
};

const cardClassName =
  "relative overflow-hidden rounded-2xl border border-foreground/10 bg-background/30 p-6 backdrop-blur supports-[backdrop-filter]:bg-background/20";

const formatDate = (value?: string | null) => {
  if (!value) return null;
  const [y, m, d] = value.split("-");
  return `${d}/${m}/${y}`;
};

/** Cuánto falta para el próximo grado. */
export function MemberPromotion({ progress }: { progress: MemberProgressData }) {
  if (!progress.proximoGrado) return null;
  const done = progress.asistenciasGrado ?? null;
  const needed = progress.asistenciasNecesarias ?? null;
  const percent = done !== null && needed ? Math.min(100, Math.round((done / needed) * 100)) : null;
  const ready = progress.estadoAscenso?.trim().toLowerCase() === "sí";
  // En la planilla hay requisitos marcados solo con una "x".
  const requirement = (progress.requisito?.trim().length ?? 0) > 2 ? progress.requisito : null;

  return (
    <section className={cardClassName} aria-labelledby="ascenso-titulo">
      <h2 id="ascenso-titulo" className="text-lg font-semibold text-foreground">
        Próximo ascenso: {progress.proximoGrado}
      </h2>
      {percent !== null ? (
        <>
          <div
            className="mt-3 h-2 overflow-hidden rounded-full bg-foreground/15"
            role="progressbar"
            aria-label="Asistencias en el grado"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <div className="h-full rounded-full bg-foreground" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-2 text-sm text-foreground/80">
            {done} de {needed} asistencias en el grado
          </p>
        </>
      ) : null}
      {ready || (progress.estadoAscenso?.trim().length ?? 0) > 2 ? (
        <p className="mt-3 text-sm font-semibold text-foreground">
          {ready ? "Cumplís lo que pide la planilla para ascender" : progress.estadoAscenso}
        </p>
      ) : null}
      {requirement ? <p className="mt-1 text-sm text-foreground/80">Requisito: {requirement}</p> : null}
      {progress.cumpleTiempo ? (
        <p className="mt-1 text-sm text-foreground/80">
          Tiempo en el grado: {progress.cumpleTiempo === "Sí" ? "cumplido" : progress.cumpleTiempo}
        </p>
      ) : null}
    </section>
  );
}

/** Situación y fechas de la planilla. */
export function MemberRecord({ progress }: { progress: MemberProgressData }) {
  const rows = (
    [
      ["Situación", progress.situacion],
      ["Escuadra", progress.escuadra],
      ["Ingreso", formatDate(progress.ingreso)],
      ["Último ascenso", formatDate(progress.ultimoAscenso)],
      ["Última asistencia", formatDate(progress.ultimaAsistencia)],
    ] as Array<[string, string | null | undefined]>
  ).filter(([, value]) => value);
  if (!rows.length) return null;

  return (
    <section className={cardClassName} aria-labelledby="legajo-titulo">
      <h2 id="legajo-titulo" className="text-lg font-semibold text-foreground">
        Legajo
      </h2>
      <dl className="mt-3 grid gap-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-foreground/75">{label}</dt>
            <dd className="text-right font-semibold text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function LinkRosterAccount({ api }: { api: { backendBaseUrl: string; accessToken: string } }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linked, setLinked] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`${api.backendBaseUrl}/auth/claim`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${api.accessToken}`,
        },
        body: JSON.stringify({ codigo: code.trim() }),
      });
      if (response.ok) {
        setLinked(true);
        return;
      }
      const body = (await response.json().catch(() => null)) as { message?: unknown } | null;
      setError(
        typeof body?.message === "string" ? body.message : "Revisá el código: son 12 letras y números.",
      );
    } catch {
      setError("La página no respondió. Probá de nuevo en un minuto.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={cardClassName} aria-labelledby="vincular-titulo">
      <h2 id="vincular-titulo" className="text-sm font-semibold text-foreground">
        Vinculá tu legajo
      </h2>
      {linked ? (
        <div role="status">
          <p className="mt-2 text-sm text-foreground/70">
            Listo. Volvé a entrar con la misma cuenta para ver tu rango, cursos y asistencias.
          </p>
          <button
            type="button"
            onClick={() => window.location.assign("/api/auth/logout?next=/unete")}
            className="mt-4 inline-flex h-10 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background hover:bg-foreground/90"
          >
            Volver a entrar
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit}>
          <p className="mt-2 text-sm text-foreground/70">
            Si ya sos parte de la Compañía, escribí el código que te dio el mando. Solo se usa una vez.
          </p>
          <label htmlFor="codigo-legajo" className="mt-4 block text-sm font-semibold text-foreground">
            Código
          </label>
          <input
            id="codigo-legajo"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="XXXX-XXXX-XXXX"
            autoComplete="off"
            required
            minLength={12}
            maxLength={20}
            aria-describedby={error ? "codigo-error" : undefined}
            className="mt-1 w-full rounded-xl border border-foreground/10 bg-background/40 px-3 py-2 text-sm tracking-widest text-foreground placeholder:text-foreground/40"
          />
          {error ? (
            <p id="codigo-error" role="alert" className="mt-2 text-sm font-semibold text-destructive">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={busy}
            className="mt-4 inline-flex h-10 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
          >
            {busy ? "Vinculando..." : "Vincular"}
          </button>
        </form>
      )}
    </section>
  );
}
