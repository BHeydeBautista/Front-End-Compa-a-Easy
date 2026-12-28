"use client";

import { ArrowDown } from "lucide-react";
import { useState } from "react";

type Session = {
  id: number;
  jugadores: { nombre: string; minutos: number; bajas: number | null; muertes: number | null }[];
};
type Row = { nombre: string; sesiones: number; minutos: number; bajas: number; muertes: number };
type SortKey = Exclude<keyof Row, "nombre">;

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "sesiones", label: "Sesiones" },
  { key: "minutos", label: "Tiempo" },
  { key: "bajas", label: "Bajas" },
  { key: "muertes", label: "Muertes" },
];

const time = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`);

export function AttendanceRanking({ sessions }: { sessions: Session[] }) {
  const [sort, setSort] = useState<SortKey>("sesiones");

  const rows = new Map<string, Row>();
  for (const s of sessions) {
    for (const p of s.jugadores) {
      // "Cpt. Winters" y "Sgt. Winters" son la misma persona antes y después de un ascenso.
      const nombre = p.nombre.replace(/^\S+\.\s+/, "");
      const row = rows.get(nombre) ?? { nombre, sesiones: 0, minutos: 0, bajas: 0, muertes: 0 };
      row.sesiones += 1;
      row.minutos += p.minutos;
      row.bajas += p.bajas ?? 0;
      row.muertes += p.muertes ?? 0;
      rows.set(nombre, row);
    }
  }
  const sorted = [...rows.values()].sort((a, b) => b[sort] - a[sort] || b.minutos - a.minutos || a.nombre.localeCompare(b.nombre));

  return (
    <div>
      <h3 className="text-lg font-semibold text-foreground">Ranking</h3>
      <p className="mt-1 text-sm text-foreground/70">
        {sessions.length === 1 ? "Con la única sesión registrada." : `Suma de las últimas ${sessions.length} sesiones registradas.`}
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead>
            <tr className="border-b border-foreground/15">
              <th scope="col" className="w-10 py-2 font-medium text-foreground/60">
                <span className="sr-only">Puesto</span>
              </th>
              <th scope="col" className="py-2 pr-4 font-medium text-foreground/60">Nombre</th>
              {COLUMNS.map((c) => (
                <th key={c.key} scope="col" aria-sort={sort === c.key ? "descending" : "none"} className="py-0 pr-4 font-medium">
                  <button
                    type="button"
                    onClick={() => setSort(c.key)}
                    className={
                      "inline-flex h-11 items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 " +
                      (sort === c.key ? "font-semibold text-foreground" : "text-foreground/60 hover:text-foreground")
                    }
                  >
                    {c.label}
                    <ArrowDown className={`h-3.5 w-3.5 ${sort === c.key ? "" : "opacity-0"}`} aria-hidden="true" />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => (
              <tr key={r.nombre} className="border-b border-foreground/10">
                <td className={`py-3 font-semibold tabular-nums ${i === 0 ? "text-leader" : "text-foreground/60"}`}>{i + 1}</td>
                <td className="py-3 pr-4 font-semibold text-foreground">{r.nombre}</td>
                <td className="py-3 pr-4 tabular-nums">{r.sesiones}</td>
                <td className="whitespace-nowrap py-3 pr-4 tabular-nums">{time(r.minutos)}</td>
                <td className="py-3 pr-4 tabular-nums">{r.bajas}</td>
                <td className="py-3 pr-4 tabular-nums">{r.muertes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
