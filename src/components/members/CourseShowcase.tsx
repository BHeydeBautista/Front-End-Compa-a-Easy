"use client";

import Image from "next/image";
import { Check, Search } from "lucide-react";
import { useState } from "react";
import { DiplomaUpload, type DiplomaOwner } from "@/components/members/DiplomaUpload";
import { cn } from "@/lib/utils";

export type CourseEntry = {
  /** Solo en los aprobados que ve la persona misma o un administrador. */
  courseId?: number;
  abbr: string;
  name: string;
  logo: string | null;
  /** Qué hace quien tiene el curso, según la planilla. */
  does?: string | null;
  /** Su diploma; null si falta cargarlo. Solo para la persona misma y los administradores. */
  diploma?: string | null;
};

type Filter = "todos" | "aprobados" | "disponibles";

const plain = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\./g, "")
    .toLowerCase();

// "CURSO DE RADIO LARGA" -> "Radio larga": todas las tarjetas repiten "Curso de".
function shortName(name: string) {
  const short = name.trim().replace(/^curso\s+(de\s+|del\s+)?/i, "").toLowerCase() || name;
  if (short.startsWith("(")) return "Sin nombre en la planilla";
  return short.charAt(0).toUpperCase() + short.slice(1);
}

export function CourseShowcase({
  approved,
  available,
  showAvailable,
  owner = null,
}: {
  approved: CourseEntry[];
  available: CourseEntry[];
  showAvailable: boolean;
  /** En el perfil propio, para cargar los diplomas. */
  owner?: DiplomaOwner | null;
}) {
  const [filter, setFilter] = useState<Filter>("todos");
  const [query, setQuery] = useState("");

  const total = approved.length + available.length;
  const all = [
    ...approved.map((c) => ({ ...c, done: true })),
    ...(showAvailable ? available.map((c) => ({ ...c, done: false })) : []),
  ];
  const q = plain(query.trim());
  const visible = all.filter(
    (c) =>
      (filter === "todos" || (filter === "aprobados") === c.done) &&
      (!q || plain(c.abbr).includes(q) || plain(c.name).includes(q)),
  );

  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: "todos", label: "Todos", count: total },
    { id: "aprobados", label: "Aprobados", count: approved.length },
    { id: "disponibles", label: "Disponibles", count: available.length },
  ];

  return (
    <div className="relative p-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold text-foreground">Cursos</h2>
        <p className="text-sm tabular-nums text-foreground/70">
          {showAvailable ? `${approved.length} de ${total} aprobados` : `${approved.length} aprobados`}
        </p>
      </div>

      {showAvailable && total > 0 ? (
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/10"
          role="progressbar"
          aria-label="Cursos aprobados"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={approved.length}
        >
          <div className="h-full rounded-full bg-leader" style={{ width: `${(approved.length / total) * 100}%` }} />
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {showAvailable ? (
          <div className="flex rounded-full border border-foreground/10 bg-background/40 p-1" role="group" aria-label="Filtrar cursos">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={filter === t.id}
                onClick={() => setFilter(t.id)}
                className={cn(
                  "h-9 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 sm:px-4",
                  filter === t.id ? "bg-foreground text-background" : "text-foreground/70 hover:text-foreground",
                )}
              >
                {t.label} <span className="tabular-nums opacity-70">{t.count}</span>
              </button>
            ))}
          </div>
        ) : null}

        <label className="relative min-w-44 flex-1">
          <span className="sr-only">Buscar curso</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/50" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar curso"
            className="h-11 w-full rounded-full border border-foreground/10 bg-background/40 pl-9 pr-4 text-sm text-foreground placeholder:text-foreground/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
          />
        </label>
      </div>

      {visible.length ? (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {visible.map((c) => (
            <li
              key={c.abbr}
              title={c.name}
              className={cn(
                "relative flex flex-col items-center rounded-xl border px-3 pb-4 pt-5 text-center transition-colors",
                c.done
                  ? "border-foreground/15 bg-foreground/[0.07] hover:border-leader/60"
                  : "border-dashed border-foreground/15 bg-background/30",
              )}
            >
              {c.done && showAvailable ? (
                <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-leader text-black">
                  <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                  <span className="sr-only">Aprobado</span>
                </span>
              ) : null}

              <span className={cn("relative grid h-20 w-20 place-items-center", !c.done && "opacity-45 grayscale")}>
                {c.logo ? (
                  <Image src={c.logo} alt="" fill sizes="80px" className="object-contain" />
                ) : (
                  <span className="grid h-16 w-16 place-items-center rounded-full border border-foreground/20 text-xs font-semibold text-foreground/70">
                    {c.abbr}
                  </span>
                )}
              </span>

              <p className="mt-3 text-sm font-semibold leading-snug text-foreground">{shortName(c.name)}</p>
              <p className="mt-1 text-xs text-foreground/60">
                {c.abbr}
                {c.done ? "" : " · Pendiente"}
              </p>
              {c.diploma ? (
                <a
                  href={`/api/diploma/${c.diploma}`}
                  target="_blank"
                  rel="noopener"
                  className="mt-2 rounded text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50"
                >
                  Ver diploma
                </a>
              ) : owner && c.courseId ? (
                <DiplomaUpload owner={owner} courseId={c.courseId} course={shortName(c.name)} loaded={false} className="mt-1" />
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 rounded-xl border border-dashed border-foreground/15 px-4 py-8 text-center text-sm text-foreground/70">
          {q ? "Ningún curso coincide con la búsqueda." : "Todavía no hay cursos en esta lista."}
        </p>
      )}
    </div>
  );
}
