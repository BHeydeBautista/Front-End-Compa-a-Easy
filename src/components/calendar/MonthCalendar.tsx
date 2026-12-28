"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { EVENT_LABEL, START_TIME, addDays, eventOn, formatDate } from "@/lib/schedule";

export type PlayedSession = { id: number; fecha: string; mision: string; presentes: number };

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};

export function MonthCalendar({ today, initialMonth, sessions }: { today: string; initialMonth: string; sessions: PlayedSession[] }) {
  const [month, setMonth] = useState(initialMonth);

  const first = `${month}-01`;
  const lead = (new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7;
  const start = addDays(first, -lead);
  const nextFirst = `${shiftMonth(month, 1)}-01`;
  const days: string[] = [];
  for (let d = start; d < nextFirst || days.length % 7; d = addDays(d, 1)) days.push(d);

  const itemsOn = (date: string) => {
    const played = sessions.filter((s) => s.fecha === date);
    const planned = played.length || date < today ? null : eventOn(date);
    return { played, planned };
  };
  const listed = days.filter((d) => d.startsWith(month) && (itemsOn(d).played.length || itemsOn(d).planned));

  const chip = (date: string) => {
    const { played, planned } = itemsOn(date);
    if (planned) {
      return (
        <span
          className={cn(
            "block rounded-md px-2 py-1 text-xs font-semibold",
            planned.kind === "mision" ? "bg-leader text-black" : "border border-foreground/25 text-foreground/85",
          )}
        >
          {EVENT_LABEL[planned.kind]}
          <span className="block font-normal">
            {planned.kind === "mision" ? START_TIME : "sábado o domingo"}
          </span>
        </span>
      );
    }
    return played.map((s) => (
      <Link
        key={s.id}
        href="/asistencias"
        className="block rounded-md bg-foreground/10 px-2 py-1 text-xs font-semibold text-foreground/85 hover:bg-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
      >
        {s.mision}
        <span className="block font-normal">{s.presentes} presentes</span>
      </Link>
    ));
  };

  const arrow =
    "grid h-11 w-11 place-items-center rounded-full border border-foreground/15 text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40";

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-foreground first-letter:uppercase" aria-live="polite">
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

      <table className="mt-5 hidden w-full table-fixed border-collapse sm:table">
        <thead>
          <tr>
            {WEEKDAYS.map((d) => (
              <th key={d} scope="col" className="pb-2 text-left text-xs font-medium text-foreground/60">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: days.length / 7 }, (_, w) => (
            <tr key={days[w * 7]}>
              {days.slice(w * 7, w * 7 + 7).map((d) => {
                const inMonth = d.startsWith(month);
                return (
                  <td key={d} className="h-24 border border-foreground/10 p-2 align-top">
                    {inMonth ? (
                      <>
                        <span
                          className={cn(
                            "mb-1 inline-grid h-6 min-w-6 place-items-center rounded-full text-xs tabular-nums",
                            d === today ? "bg-foreground px-1 font-bold text-background" : "text-foreground/70",
                          )}
                        >
                          {Number(d.slice(8))}
                        </span>
                        {chip(d)}
                      </>
                    ) : null}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="mt-5 divide-y divide-foreground/10 border-y border-foreground/10 sm:hidden">
        {listed.map((d) => (
          <li key={d} className="flex items-center justify-between gap-4 py-3">
            <span className="text-sm text-foreground first-letter:uppercase">
              {formatDate(d, { weekday: "long", day: "numeric" })}
            </span>
            <span className="w-36 shrink-0">{chip(d)}</span>
          </li>
        ))}
      </ul>
      {listed.length ? null : (
        <p className="mt-5 text-sm text-foreground/70">No hay actividades este mes.</p>
      )}
    </div>
  );
}
