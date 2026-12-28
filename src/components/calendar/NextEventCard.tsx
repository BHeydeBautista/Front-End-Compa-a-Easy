"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatDate, localTime, nextEvent } from "@/lib/schedule";
import { useViewer } from "@/lib/use-member";

const HEADING = { mision: "Próxima misión", entrenamiento: "Próximo entrenamiento", actividad: "Próxima actividad" };

/** Próxima misión, entrenamiento o actividad, con la hora del país de cada uno. */
export function NextEventCard() {
  const { notices } = useViewer();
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

  const event = now === null ? null : nextEvent(now, notices);
  const local = event && localTime(event.start);
  const minutes = event && now !== null ? Math.ceil((event.start - now) / 60_000) : 0;
  const left =
    minutes <= 0
      ? "Empezó"
      : minutes < 60
        ? `Faltan ${minutes} min`
        : minutes < 48 * 60
          ? `Faltan ${Math.round(minutes / 60)} horas`
          : `Faltan ${Math.floor(minutes / 1440)} días`;

  return (
    <section aria-label="Próxima fecha" className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-2xl border border-foreground/10 bg-background/70 px-5 py-3 text-sm text-foreground/85 backdrop-blur sm:px-6">
      {event ? (
        <p>
          <span className="font-semibold text-foreground">
            {HEADING[event.kind]}
            {event.kind === "actividad" ? `, ${event.title}` : ""}:
          </span>{" "}
          {formatDate(event.date, { weekday: "long", day: "numeric", month: "long" })}, {local === event.time ? `${event.time} (Argentina)` : `${local} en tu país`}. {left}.
        </p>
      ) : null}
      <Link href="/calendario" className="ml-auto font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
        Ver calendario
      </Link>
    </section>
  );
}
