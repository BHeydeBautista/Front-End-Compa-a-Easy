"use client";

import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { resolveRankImage } from "@/lib/rank-images";
import { cn } from "@/lib/utils";
import { PhotoReview } from "./PhotoReview";
import { MemberEditor } from "./MemberEditor";
import {
  DIVISION_LABEL,
  ROLE_LABEL,
  divisionLabel,
  isReserve,
  manualCount,
  plain,
  teamNames,
  type AdminCourse,
  type AdminMember,
  type AdminRank,
} from "./member-types";

const button =
  "inline-flex h-10 items-center justify-center rounded-full border border-foreground/15 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 disabled:opacity-50";
const control =
  "h-11 rounded-full border border-foreground/15 bg-background px-4 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40";

export function MembersManager({
  members,
  ranks,
  courses,
  busy,
  backendBaseUrl,
  accessToken,
  selfId,
  onSaved,
  onDeactivate,
  onRestore,
}: {
  members: AdminMember[];
  ranks: AdminRank[];
  courses: AdminCourse[];
  busy: boolean;
  backendBaseUrl: string;
  accessToken: string;
  selfId: number | null;
  onSaved: (member: AdminMember) => void;
  onDeactivate: (id: number) => void;
  onRestore: (id: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [division, setDivision] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // id de cuenta -> usuario en Arma Units. Null mientras no se sabe.
  const [inUnit, setInUnit] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    let live = true;
    apiRequest<{ dentro: Record<string, string> | null }>(`${backendBaseUrl}/arma-unit`, accessToken)
      .then((r) => live && setInUnit(r.dentro))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [backendBaseUrl, accessToken]);

  const order = new Map(ranks.map((r) => [r.id, r.sortOrder]));
  const q = plain(query.trim());
  const shown = members
    .filter(
      (m) =>
        Boolean(m.deletedAt) === showInactive &&
        (!division || m.division === division) &&
        (!q || [m.name, m.publicName, m.rank?.name, m.email].some((v) => plain(v ?? "").includes(q))),
    )
    .sort(
      (a, b) =>
        (order.get(b.rankId ?? -1) ?? -1) - (order.get(a.rankId ?? -1) ?? -1) || a.name.localeCompare(b.name),
    );
  const inactive = members.filter((m) => m.deletedAt).length;
  const editing = members.find((m) => m.id === editingId);

  return (
    <section className="mt-6 rounded-2xl border border-foreground/10 bg-background/70 p-5 backdrop-blur sm:p-6">
      <PhotoReview backendBaseUrl={backendBaseUrl} accessToken={accessToken} />
      <h2 className="mt-5 text-lg font-semibold text-foreground first:mt-0">Integrantes</h2>
      <p className="mt-1 text-sm text-foreground/70">
        Elegí a alguien para cambiarle rango, equipo, cursos, asistencias o permisos.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/50" aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar integrante"
            placeholder="Buscar por nombre o rango"
            className={cn(control, "w-full pl-10")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select aria-label="División" className={control} value={division} onChange={(e) => setDivision(e.target.value)}>
          <option value="">Todas las divisiones</option>
          {Object.entries(DIVISION_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {inactive || showInactive ? (
          <button type="button" className={cn(button, "h-11")} aria-pressed={showInactive} onClick={() => setShowInactive((v) => !v)}>
            {showInactive ? "Ver activos" : `Ver dados de baja (${inactive})`}
          </button>
        ) : null}
      </div>

      <ul className="mt-5 divide-y divide-foreground/10 border-y border-foreground/10">
        {shown.map((m) => {
          const fixed = manualCount(m);
          const notes = [
            m.role !== "user" ? ROLE_LABEL[m.role] : null,
            m.rosterKey && !m.linkedAt ? "Todavía no entró" : null,
            m.rosterKey ? null : "Fuera de la planilla",
            fixed ? "Con cambios a mano" : null,
            inUnit && m.rank && !m.deletedAt && !inUnit[m.id] ? "Falta en la unidad de Arma" : null,
          ].filter(Boolean);
          return (
            <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3">
              <button
                type="button"
                onClick={() => setEditingId(m.id)}
                className="flex min-w-60 flex-1 items-center gap-4 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
              >
                <Image
                  src={resolveRankImage(m.rank?.name ?? "", m.division)}
                  alt=""
                  width={44}
                  height={44}
                  className="h-11 w-11 shrink-0 object-contain"
                />
                <span className="min-w-0">
                  <span className="block truncate text-base font-semibold text-foreground">
                    {m.name}
                    {isReserve(m) ? <span className="ml-2 text-sm font-semibold text-reserve">Reserva</span> : null}
                  </span>
                  <span className="block text-sm text-foreground/70">
                    {[m.rank?.name ?? "Sin rango", divisionLabel(m.division), m.team].filter(Boolean).join(" · ")}
                  </span>
                  {notes.length ? <span className="block text-xs text-foreground/60">{notes.join(" · ")}</span> : null}
                </span>
              </button>
              <p className="w-40 text-sm tabular-nums text-foreground/80">
                {m.approvedCourses?.length ?? 0} de {courses.length} cursos
                <span className="block text-foreground/60">
                  {m.missionAttendanceCount ?? 0} mis. · {m.trainingAttendanceCount ?? 0} ent.
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {m.deletedAt ? (
                  <button type="button" className={button} disabled={busy} onClick={() => onRestore(m.id)}>
                    Dar de alta
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className={cn(button, "bg-foreground text-background hover:bg-foreground/90")}
                      onClick={() => setEditingId(m.id)}
                    >
                      Editar
                    </button>
                    <Link href={`/usuario/${m.id}`} className={button}>
                      Ver perfil
                    </Link>
                    {m.id === selfId ? null : (
                      <button type="button" className={cn(button, "text-reserve")} disabled={busy} onClick={() => onDeactivate(m.id)}>
                        Dar de baja
                      </button>
                    )}
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {shown.length ? null : (
        <p className="py-8 text-center text-sm text-foreground/70">
          {busy ? "Cargando integrantes…" : "No hay integrantes que coincidan."}
        </p>
      )}

      {editing ? (
        <MemberEditor
          key={editing.id}
          member={editing}
          ranks={ranks}
          courses={courses}
          teams={teamNames(members)}
          isSelf={editing.id === selfId}
          backendBaseUrl={backendBaseUrl}
          accessToken={accessToken}
          onSaved={onSaved}
          onClose={() => setEditingId(null)}
        />
      ) : null}
    </section>
  );
}
