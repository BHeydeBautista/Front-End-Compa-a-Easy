"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import type { Notice } from "@/lib/notices";
import { addDays, argentinaDate, eventsOn, formatDate, localTime, nextEvents, suspensionOn, type ScheduledEvent } from "@/lib/schedule";
import { cn } from "@/lib/utils";

export type PlayedSession = { id: number; fecha: string; mision: string; presentes: number };

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};
const stamp = (at: number) => new Date(at).toISOString().replace(/[-:]|\.\d+/g, "");
const googleUrl = (e: ScheduledEvent) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: `Compañía Easy: ${e.title}`, dates: `${stamp(e.start)}/${stamp(e.end)}` })}`;

const COLOR = { mision: "bg-leader text-black", entrenamiento: "bg-sky-300 text-black", actividad: "bg-emerald-300 text-black" };

const never = () => () => {};
/** La hora de cada país se conoce recién en el navegador. */
const useMounted = () => useSyncExternalStore(never, () => true, () => false);

export function MonthCalendar({ now, sessions, notices }: { now: number; sessions: PlayedSession[]; notices: Notice[] }) {
  const today = argentinaDate(now);
  const upcoming = nextEvents(now, notices, 5);
  const [selected, setSelected] = useState(upcoming[0].date);
  const [month, setMonth] = useState(upcoming[0].date.slice(0, 7));
  const mounted = useMounted();

  const first = `${month}-01`;
  const start = addDays(first, -((new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7));
  const nextFirst = `${shiftMonth(month, 1)}-01`;
  const days: string[] = [];
  for (let d = start; d < nextFirst || days.length % 7; d = addDays(d, 1)) days.push(d);

  const itemsOn = (date: string) => {
    const played = sessions.filter((s) => s.fecha === date);
    return { played, planned: played.length || date < today ? [] : eventsOn(date, notices), off: suspensionOn(date, notices) };
  };
  const hours = (e: ScheduledEvent) => {
    const local = mounted ? localTime(e.start) : e.time;
    return local === e.time ? `${e.time} (Argentina)` : `${local} en tu país, ${e.time} en Argentina`;
  };
  const select = (date: string) => {
    setSelected(date);
    setMonth(date.slice(0, 7));
  };

  const day = itemsOn(selected);
  const arrow =
    "grid h-11 w-11 place-items-center rounded-full border border-foreground/15 text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40";

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xl font-semibold tracking-tight text-foreground first-letter:uppercase" aria-live="polite">
            {formatDate(first, { month: "long", year: "numeric" })}
          </h3>
          <div className="flex gap-2">
            <button type="button" className={arrow} aria-label="Mes anterior" onClick={() => setMonth(shiftMonth(month, -1))}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" className={arrow} aria-label="Mes siguiente" onClick={() => setMonth(shiftMonth(month, 1))}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <table className="mt-4 w-full table-fixed border-collapse">
          <thead>
            <tr>
              {WEEKDAYS.map((d) => (
                <th key={d} scope="col" className="pb-2 text-center text-xs font-medium text-foreground/75 sm:text-left">
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: days.length / 7 }, (_, w) => (
              <tr key={days[w * 7]}>
                {days.slice(w * 7, w * 7 + 7).map((d) => {
                  if (!d.startsWith(month)) return <td key={d} className="border border-foreground/10" />;
                  const { played, planned, off } = itemsOn(d);
                  const chips = [
                    ...played.map((s) => ({ id: `s${s.id}`, text: s.mision, color: "bg-foreground/20 text-foreground" })),
                    ...planned.map((e) => ({ id: `${e.kind}${e.start}${e.title}`, text: e.title, color: COLOR[e.kind] })),
                    ...(off ? [{ id: "off", text: "Suspendido", color: "border border-reserve text-foreground line-through" }] : []),
                  ];
                  return (
                    <td key={d} className="border border-foreground/10 p-0">
                      <button
                        type="button"
                        aria-pressed={d === selected}
                        aria-label={[formatDate(d, { weekday: "long", day: "numeric", month: "long" }), ...chips.map((c) => c.text)].join(", ")}
                        onClick={() => setSelected(d)}
                        className={cn(
                          "flex h-14 w-full cursor-pointer flex-col items-center gap-1 p-1 transition-colors hover:bg-foreground/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground sm:h-24 sm:items-stretch sm:p-1.5",
                          d === selected && "bg-foreground/10 outline-2 -outline-offset-2 outline-foreground/60",
                        )}
                      >
                        <span className={cn("grid h-6 min-w-6 place-items-center self-center rounded-full text-xs tabular-nums sm:self-start", d === today ? "bg-foreground px-1 font-bold text-background" : "text-foreground/85")}>
                          {Number(d.slice(8))}
                        </span>
                        <span className="flex gap-1 sm:flex-col" aria-hidden="true">
                          {chips.map((c) => (
                            <span key={c.id} className={cn("h-2 w-2 truncate rounded-full text-left text-[0] sm:h-auto sm:w-auto sm:rounded sm:px-1.5 sm:py-0.5 sm:text-xs sm:font-semibold", c.color)}>
                              {c.text}
                            </span>
                          ))}
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid content-start gap-8">
        <section aria-live="polite" aria-labelledby="dia-titulo" className="rounded-2xl border border-foreground/15 bg-foreground/[0.04] p-5">
          <h3 id="dia-titulo" className="text-lg font-semibold text-foreground first-letter:uppercase">
            {formatDate(selected, { weekday: "long", day: "numeric", month: "long" })}
          </h3>
          {day.off ? (
            <p className="mt-2 text-sm leading-6 text-foreground/85">
              <span className="font-semibold text-reserve">Suspendido: </span>
              {day.off.title}
              {day.off.body ? <span className="block whitespace-pre-line">{day.off.body}</span> : null}
            </p>
          ) : null}
          {day.played.map((s) => (
            <div key={s.id} className="mt-3">
              <p className="text-base font-semibold text-foreground">{s.mision}</p>
              <p className="text-sm text-foreground/85">
                {s.presentes} presentes.{" "}
                <Link href="/asistencias" className="font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
                  Ver asistencias
                </Link>
              </p>
            </div>
          ))}
          {day.planned.map((e) => (
            <div key={`${e.start}${e.title}`} className="mt-3">
              <p className="text-base font-semibold text-foreground">{e.title}</p>
              <p className="text-sm text-foreground/85">{hours(e)}</p>
              {e.body ? <p className="mt-1 whitespace-pre-line text-sm leading-6 text-foreground/85">{e.body}</p> : null}
              {e.kind === "entrenamiento" ? <p className="mt-1 text-sm leading-6 text-foreground/85">Se hace el sábado o el domingo.</p> : null}
              <a href={googleUrl(e)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
                Agregar a Google Calendar
              </a>
            </div>
          ))}
          {!day.off && !day.played.length && !day.planned.length ? <p className="mt-2 text-sm text-foreground/85">Sin actividades este día.</p> : null}
        </section>

        <section aria-labelledby="proximas-titulo">
          <h3 id="proximas-titulo" className="text-lg font-semibold text-foreground">
            Próximas fechas
          </h3>
          <ul className="mt-2 divide-y divide-foreground/10 border-y border-foreground/10">
            {upcoming.map((e) => (
              <li key={`${e.start}${e.title}`}>
                <button
                  type="button"
                  onClick={() => select(e.date)}
                  className="flex min-h-12 w-full cursor-pointer items-center gap-3 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50"
                >
                  <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", COLOR[e.kind])} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate font-semibold text-foreground">{e.title}</span>
                  <span className="shrink-0 tabular-nums text-foreground/85">{formatDate(e.date, { weekday: "short", day: "numeric", month: "short" })}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
