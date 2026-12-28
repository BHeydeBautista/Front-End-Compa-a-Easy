"use client";

import { useState } from "react";
import type { GearRow } from "@/lib/company";

const control =
  "mt-1.5 h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40";

export function GearPicker({ rows, extras }: { rows: GearRow[]; extras: { nombre: string; items: string[] }[] }) {
  const ranks = rows[0]?.porGrado.map((g) => g.grado) ?? [];
  const [rank, setRank] = useState(ranks[0] ?? "");
  const [specialty, setSpecialty] = useState("");
  const extra = extras.find((e) => e.nombre === specialty);
  const shown = rows
    .map((r) => ({ name: r.elemento, items: r.porGrado.find((g) => g.grado === rank)?.items ?? [] }))
    .filter((r) => r.items.length && !(r.items.length === 1 && r.items[0].toUpperCase() === "NO"));

  return (
    <div>
      <div className="grid gap-4 sm:max-w-xl sm:grid-cols-2">
        <label className="text-sm font-medium text-foreground/80">
          Rango
          <select className={control} value={rank} onChange={(e) => setRank(e.target.value)}>
            {ranks.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-foreground/80">
          Especialidad
          <select className={control} value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
            <option value="">Sin especialidad</option>
            {extras.map((e) => (
              <option key={e.nombre}>{e.nombre}</option>
            ))}
          </select>
        </label>
      </div>

      <div aria-live="polite">
        {extra ? (
          <section className="mt-6 rounded-2xl border border-leader/40 bg-leader/10 p-5">
            <h3 className="text-base font-semibold text-foreground">Se suma por {extra.nombre}</h3>
            <ul className="mt-2 gap-x-8 text-sm leading-7 text-foreground/80 sm:columns-2 lg:columns-3">
              {extra.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </section>
        ) : null}
        <dl className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
          {shown.map((r) => (
            <div key={r.name} className="grid gap-x-8 gap-y-1 py-3 text-sm leading-6 sm:grid-cols-[14rem_1fr]">
              <dt className="font-semibold text-foreground">{r.name}</dt>
              <dd className={r.items.length > 4 ? "gap-x-8 text-foreground/80 md:columns-2" : "text-foreground/80"}>
                {r.items.map((i, n) => (
                  <p key={n}>{i}</p>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
