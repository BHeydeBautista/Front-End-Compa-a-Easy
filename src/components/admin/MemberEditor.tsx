"use client";

import Image from "next/image";
import { Check, Minus, Plus, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { resolveRankImage } from "@/lib/rank-images";
import { cn } from "@/lib/utils";
import {
  CATEGORY_LABEL,
  DIVISION_LABEL,
  ROLE_LABEL,
  SITUATION_LABEL,
  categoryForRank,
  manualCount,
  plain,
  type AdminCourse,
  type AdminMember,
  type AdminRank,
  type MemberDivision,
  type MemberRole,
} from "./member-types";

type Draft = {
  name: string;
  role: MemberRole;
  rankId: number | null;
  division: string;
  category: string;
  situacion: string;
  team: string;
  teamRole: string;
  missions: string;
  trainings: string;
  courses: Set<number>;
};

/** Con qué correo entra a la página, para decírselo a quien no se acuerda. */
function LoginEmail({ member: { email, rosterKey, linkedAt } }: { member: AdminMember }) {
  const [copied, setCopied] = useState(false);
  const waiting = Boolean(rosterKey && !linkedAt);
  if (email.endsWith(".invalid")) {
    return <p className="text-sm leading-6 text-foreground/85">Todavía no entró a la página y la planilla no tiene su correo. Entra con cualquier cuenta de Google y pone su código de legajo.</p>;
  }
  return (
    <section aria-label="Correo con el que entra" className="rounded-2xl border border-foreground/15 p-4">
      <p className="text-sm text-foreground/75">{waiting ? "Todavía no entró. Correo de la planilla:" : "Entra a la página con este correo:"}</p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="min-w-0 break-all text-base font-semibold text-foreground">{email}</p>
        <button
          type="button"
          className={secondary}
          onClick={() =>
            navigator.clipboard.writeText(email).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          <span role="status">{copied ? "Copiado" : "Copiar"}</span>
        </button>
      </div>
      <p className="mt-1 text-sm leading-6 text-foreground/85">
        {waiting ? "Si entra con esa cuenta de Google, su legajo aparece solo. Con otra, necesita su código." : "Con otra cuenta no le aparece su legajo."}
      </p>
    </section>
  );
}

const TEAM_ROLES = ["Líder de equipo", "Líder de equipo suplente", "Integrante"];

const toDraft = (m: AdminMember): Draft => ({
  name: m.name,
  role: m.role,
  rankId: m.rankId ?? null,
  division: m.division ?? "fenix",
  category: m.category ?? "",
  situacion: m.progress?.situacion ?? "",
  team: m.team ?? "",
  teamRole: m.teamRole ?? "",
  missions: String(m.missionAttendanceCount ?? 0),
  trainings: String(m.trainingAttendanceCount ?? 0),
  courses: new Set((m.approvedCourses ?? []).flatMap((a) => (a.course ? [a.course.id] : []))),
});

const control =
  "h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 disabled:opacity-60";
const secondary =
  "inline-flex h-11 items-center justify-center rounded-full border border-foreground/15 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 disabled:opacity-50";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-foreground/80">{label}</span>
      {children}
    </label>
  );
}

function Counter({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const n = Number(value) || 0;
  const button =
    "grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-foreground/15 text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 disabled:opacity-40";
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-foreground/80">{label}</p>
      <div className="flex gap-2">
        <button type="button" className={button} aria-label={`Restar: ${label}`} disabled={n <= 0} onClick={() => onChange(String(n - 1))}>
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          aria-label={label}
          className={cn(control, "text-center tabular-nums")}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button type="button" className={button} aria-label={`Sumar: ${label}`} onClick={() => onChange(String(n + 1))}>
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function CourseIcon({ code }: { code: string }) {
  const [missing, setMissing] = useState(false);
  if (missing) return <span className="grid h-10 w-10 shrink-0 place-items-center text-[10px] font-semibold text-foreground/60">{code}</span>;
  return (
    <Image
      src={`/img/Cursos/${code}.png`}
      alt=""
      width={40}
      height={40}
      className="h-10 w-10 shrink-0 object-contain"
      onError={() => setMissing(true)}
    />
  );
}

export function MemberEditor({
  member,
  ranks,
  courses,
  teams,
  backendBaseUrl,
  accessToken,
  isSelf,
  onSaved,
  onClose,
}: {
  member: AdminMember;
  ranks: AdminRank[];
  courses: AdminCourse[];
  /** Los equipos que ya existen, para elegir. */
  teams: string[];
  backendBaseUrl: string;
  accessToken: string;
  isSelf: boolean;
  onSaved: (member: AdminMember) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [base, setBase] = useState(member);
  const [draft, setDraft] = useState(() => toDraft(member));
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setMessage(null);
    setDraft((d) => ({ ...d, [key]: value }));
  };

  // Solo se manda lo que cambió.
  const { patch, count } = useMemo(() => {
    const original = toDraft(base);
    const p: Record<string, unknown> = {};
    if (draft.name.trim() !== original.name) p.name = draft.name.trim();
    if (draft.role !== original.role) p.role = draft.role;
    if (draft.rankId !== original.rankId) p.rankId = draft.rankId;
    if (draft.division !== original.division) p.division = draft.division;
    if (draft.category !== original.category) p.category = draft.category || null;
    if (draft.situacion !== original.situacion) p.situacion = draft.situacion;
    if (draft.team.trim() !== original.team) p.team = draft.team.trim() || null;
    const teamRole = draft.team.trim() ? draft.teamRole || "Integrante" : "";
    if (teamRole !== original.teamRole) p.teamRole = teamRole || null;
    if (draft.missions !== original.missions) p.missionAttendanceCount = Number(draft.missions);
    if (draft.trainings !== original.trainings) p.trainingAttendanceCount = Number(draft.trainings);
    let total = Object.keys(p).length;
    const approve = [...draft.courses].filter((id) => !original.courses.has(id));
    const unapprove = [...original.courses].filter((id) => !draft.courses.has(id));
    if (approve.length) p.approve = approve;
    if (unapprove.length) p.unapprove = unapprove;
    total += approve.length + unapprove.length;
    return { patch: p, count: total };
  }, [base, draft]);

  const close = () => {
    if (count && !confirm("Hay cambios sin guardar. ¿Cerrar igual?")) return;
    onClose();
  };

  const run = async (request: () => Promise<AdminMember>, text: string) => {
    setBusy(true);
    setMessage(null);
    try {
      const updated = await request();
      setBase(updated);
      setDraft(toDraft(updated));
      setMessage({ kind: "ok", text });
      onSaved(updated);
    } catch (e) {
      setMessage({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const url = `${backendBaseUrl}/users/${base.id}`;
  const badNumber = [draft.missions, draft.trainings].some((v) => !/^\d+$/.test(v));
  const save = () =>
    run(() => apiRequest<AdminMember>(`${url}/ficha`, accessToken, { method: "PATCH", body: patch }), "Cambios guardados.");
  const release = () => {
    if (!confirm("La planilla va a volver a mandar en todos los datos de esta ficha. ¿Seguir?")) return;
    run(
      () => apiRequest<AdminMember>(`${url}/manual`, accessToken, { method: "DELETE" }),
      "Listo. Se actualiza con la planilla en los próximos 30 minutos.",
    );
  };

  const sortedRanks = [...ranks].sort((a, b) => b.sortOrder - a.sortOrder || a.name.localeCompare(b.name));
  const rank = ranks.find((r) => r.id === draft.rankId);
  const q = plain(query.trim());
  const shown = courses.filter((c) => !q || plain(c.code).includes(q) || plain(c.name).includes(q));
  const fixed = manualCount(base);
  const situation = base.progress?.situacion ?? "";

  return (
    <dialog
      ref={dialogRef}
      aria-label={`Editar a ${base.name}`}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-2xl border-l border-foreground/15 bg-background p-0 text-foreground backdrop:bg-black/70"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-4 border-b border-foreground/10 px-5 py-4">
          <Image
            src={resolveRankImage(rank?.name ?? "", draft.division)}
            alt=""
            width={48}
            height={48}
            className="h-12 w-12 object-contain"
          />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold">{base.name}</h2>
            <p className="truncate text-sm text-foreground/70">{rank?.name ?? "Sin rango"}</p>
          </div>
          <button type="button" onClick={close} aria-label="Cerrar" className={cn(secondary, "w-11 px-0")}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-8 overflow-y-auto px-5 py-6">
          <LoginEmail member={base} />
          <section className="grid gap-4 sm:grid-cols-2">
            <Field label="Rango">
              <select
                className={control}
                value={draft.rankId ?? ""}
                onChange={(e) => {
                  const next = ranks.find((r) => r.id === Number(e.target.value));
                  setMessage(null);
                  setDraft((d) => ({
                    ...d,
                    rankId: next?.id ?? null,
                    division: next?.division ?? d.division,
                    category: next ? categoryForRank(next.name) : d.category,
                  }));
                }}
              >
                <option value="">Sin rango</option>
                {(Object.keys(DIVISION_LABEL) as MemberDivision[]).map((div) => (
                  <optgroup key={div} label={DIVISION_LABEL[div]}>
                    {sortedRanks
                      .filter((r) => (r.division ?? "fenix") === div)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            <Field label="Nombre">
              <input className={control} value={draft.name} maxLength={80} onChange={(e) => set("name", e.target.value)} />
            </Field>
            <Field label="División">
              <select className={control} value={draft.division} onChange={(e) => set("division", e.target.value)}>
                {Object.entries(DIVISION_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Categoría">
              <select className={control} value={draft.category} onChange={(e) => set("category", e.target.value)}>
                <option value="">Según el rango</option>
                {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Situación">
              <select className={control} value={draft.situacion} onChange={(e) => set("situacion", e.target.value)}>
                {situation in SITUATION_LABEL ? null : <option value={situation}>{situation || "Sin dato"}</option>}
                {Object.entries(SITUATION_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <span className="mt-1.5 block text-xs text-foreground/60">En reserva conserva el grado y los cursos, pero no ocupa puesto.</span>
            </Field>
            <Field label="Equipo de fuego">
              <input
                className={control}
                list="equipos-de-fuego"
                value={draft.team}
                maxLength={60}
                placeholder="Sin equipo"
                onChange={(e) => set("team", e.target.value)}
              />
              <datalist id="equipos-de-fuego">
                {teams.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
              <span className="mt-1.5 block text-xs text-foreground/60">Elegí uno o escribí el nombre de uno nuevo.</span>
            </Field>
            <Field label="Puesto en el equipo">
              <select
                className={control}
                value={draft.team.trim() ? draft.teamRole || "Integrante" : ""}
                disabled={!draft.team.trim()}
                onChange={(e) => set("teamRole", e.target.value)}
              >
                {draft.team.trim() ? null : <option value="">Sin equipo</option>}
                {[...new Set([...TEAM_ROLES, ...(draft.teamRole ? [draft.teamRole] : [])])].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            <Counter label="Misiones" value={draft.missions} onChange={(v) => set("missions", v)} />
            <Counter label="Entrenamientos" value={draft.trainings} onChange={(v) => set("trainings", v)} />
            <div className="sm:col-span-2">
              <Field label="Permisos en la página">
                <select
                  className={control}
                  value={draft.role}
                  disabled={isSelf}
                  onChange={(e) => set("role", e.target.value as MemberRole)}
                >
                  {Object.entries(ROLE_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              {isSelf ? (
                <p className="mt-1.5 text-xs text-foreground/60">No podés cambiar tus propios permisos.</p>
              ) : draft.role === "super_admin" && base.role !== "super_admin" ? (
                <p className="mt-1.5 text-xs text-leader">Va a poder cambiar todo, incluso a los demás administradores.</p>
              ) : null}
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold">
                Cursos aprobados{" "}
                <span className="font-normal tabular-nums text-foreground/70">
                  {draft.courses.size} de {courses.length}
                </span>
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  className={secondary}
                  disabled={draft.courses.size === courses.length}
                  onClick={() => set("courses", new Set(courses.map((c) => c.id)))}
                >
                  Aprobar todos
                </button>
                <button type="button" className={secondary} disabled={!draft.courses.size} onClick={() => set("courses", new Set())}>
                  Quitar todos
                </button>
              </div>
            </div>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/50" aria-hidden="true" />
              <input
                type="search"
                aria-label="Buscar curso"
                placeholder="Buscar curso"
                className={cn(control, "pl-9")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {shown.map((c) => {
                const on = draft.courses.has(c.id);
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        const next = new Set(draft.courses);
                        if (on) next.delete(c.id);
                        else next.add(c.id);
                        set("courses", next);
                      }}
                      className={cn(
                        "flex min-h-16 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40",
                        on ? "border-leader/60 bg-leader/10" : "border-foreground/10 hover:bg-foreground/5",
                      )}
                    >
                      <CourseIcon code={c.code} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold leading-snug first-letter:uppercase">
                          {c.name.replace(/^curso\s+(de\s+|del\s+)?/i, "").toLowerCase()}
                        </span>
                        <span className="text-xs text-foreground/60">{c.code}</span>
                      </span>
                      <span
                        className={cn(
                          "grid h-6 w-6 shrink-0 place-items-center rounded-full border",
                          on ? "border-leader bg-leader text-black" : "border-foreground/25",
                        )}
                        aria-hidden="true"
                      >
                        {on ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {shown.length ? null : <p className="mt-3 text-sm text-foreground/70">Ningún curso coincide con la búsqueda.</p>}
          </section>

          {base.rosterKey ? (
            <section className="border-t border-foreground/10 pt-5 text-sm text-foreground/80">
              <p>
                {fixed
                  ? `Hay ${fixed} ${fixed === 1 ? "dato cambiado" : "datos cambiados"} a mano que la planilla no pisa. El resto se actualiza solo.`
                  : "Los datos salen de la planilla. Lo que cambies acá queda fijo y la planilla no lo pisa."}
              </p>
              {fixed ? (
                <button type="button" className={cn(secondary, "mt-3")} disabled={busy} onClick={release}>
                  Volver a los datos de la planilla
                </button>
              ) : null}
            </section>
          ) : null}
        </div>

        <footer className="border-t border-foreground/10 px-5 py-4">
          <p
            role="status"
            className={cn("text-sm empty:hidden", message?.kind === "error" ? "font-semibold text-reserve" : "text-foreground/80")}
          >
            {message?.text ?? ""}
          </p>
          <div className="mt-2 flex items-center justify-end gap-3">
            {count ? (
              <button
                type="button"
                className={secondary}
                disabled={busy}
                onClick={() => {
                  setMessage(null);
                  setDraft(toDraft(base));
                }}
              >
                Descartar
              </button>
            ) : null}
            <button
              type="button"
              onClick={save}
              disabled={busy || !count || badNumber || draft.name.trim().length < 2}
              className="inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-40"
            >
              {busy ? "Guardando…" : count ? `Guardar ${count} ${count === 1 ? "cambio" : "cambios"}` : "Sin cambios"}
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
