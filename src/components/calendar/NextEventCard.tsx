"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EVENT_LABEL, START_TIME, formatDate, nextEvent } from "@/lib/schedule";

/** Próxima misión o entrenamiento, con la hora del país de cada uno. */
export function NextEventCard({ strip = false }: { strip?: boolean }) {
  // La hora se conoce recién en el navegador.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const event = now === null ? null : nextEvent(now);
  const local = event
    ? new Date(event.start).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    : null;
  const minutes = event && now !== null ? Math.ceil((event.start - now) / 60_000) : 0;
  const left =
    minutes <= 0
      ? "Empezó"
      : minutes < 60
        ? `Faltan ${minutes} min`
        : minutes < 48 * 60
          ? `Faltan ${Math.round(minutes / 60)} horas`
          : `Faltan ${Math.floor(minutes / 1440)} días`;

  if (strip) {
    return (
      <section aria-label="Próxima fecha" className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-2xl border border-foreground/10 bg-background/70 px-5 py-3 text-sm text-foreground/85 backdrop-blur sm:px-6">
        {event ? (
          <p>
            <span className="font-semibold text-foreground">{event.kind === "mision" ? "Próxima misión" : "Próximo entrenamiento"}:</span>{" "}
            {formatDate(event.date, { weekday: "long", day: "numeric", month: "long" })}, {local === START_TIME ? `${START_TIME} (Argentina)` : `${local} en tu país`}. {left}.
          </p>
        ) : null}
        <Link href="/calendario" className="ml-auto font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
          Ver calendario
        </Link>
      </section>
    );
  }

  return (
    <section aria-labelledby="proximo-titulo" className="flex min-h-36 flex-col rounded-2xl border border-foreground/10 bg-background/70 p-5 backdrop-blur">
      <h2 id="proximo-titulo" className="text-sm font-semibold text-foreground/80">
        {event ? (event.kind === "mision" ? "Próxima misión" : "Próximo entrenamiento") : EVENT_LABEL.mision}
      </h2>
      {event ? (
        <>
          <p className="mt-2 text-xl font-semibold tracking-tight text-foreground first-letter:uppercase">
            {formatDate(event.date, { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <p className="mt-1 text-sm text-foreground/80">
            {local === START_TIME ? `${START_TIME} (Argentina)` : `${local} en tu país, ${START_TIME} en Argentina`}. {left}.
          </p>
        </>
      ) : null}
      <Link href="/calendario" className="mt-auto pt-3 text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
        Ver calendario
      </Link>
    </section>
  );
}
