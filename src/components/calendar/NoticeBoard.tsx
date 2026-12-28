"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api-client";
import { KIND_LABEL, currentNotices, type Notice, type NoticeKind } from "@/lib/notices";
import { START_TIME, argentinaDate, formatDate } from "@/lib/schedule";
import { cn } from "@/lib/utils";

export type StaffApi = { backendBaseUrl: string; accessToken: string };
type Draft = { kind: NoticeKind; title: string; body: string; date: string; time: string };

const control =
  "mt-1.5 w-full rounded-xl border border-foreground/15 bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40";
const button =
  "inline-flex h-11 items-center justify-center rounded-full border border-foreground/20 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-50";
const primary = cn(button, "border-transparent bg-foreground text-background hover:bg-foreground/90");

const KINDS: { id: NoticeKind; label: string; help: string }[] = [
  { id: "aviso", label: "Aviso", help: "Un mensaje para todos." },
  { id: "actividad", label: "Actividad nueva", help: "Se suma al calendario ese día." },
  { id: "suspension", label: "Suspender un día", help: "Saca del calendario la misión o el entrenamiento de ese día." },
];

const toDraft = (n?: Notice): Draft => ({
  kind: n?.kind ?? "aviso",
  title: n?.title ?? "",
  body: n?.body ?? "",
  date: n?.date ?? "",
  time: n?.time ?? START_TIME,
});

const when = (n: Notice) =>
  n.kind === "aviso" || !n.date
    ? null
    : `${formatDate(n.date, { weekday: "long", day: "numeric", month: "long" })}${n.time ? `, ${n.time} (Argentina)` : ""}`;

export function NoticeItem({ notice: n, children }: { notice: Notice; children?: React.ReactNode }) {
  const day = when(n);
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4">
      <div className="min-w-0 max-w-prose">
        <p className="text-base font-semibold text-foreground">
          {n.kind === "aviso" ? null : <span className={n.kind === "suspension" ? "text-reserve" : "text-leader"}>{KIND_LABEL[n.kind]}: </span>}
          {n.title}
        </p>
        {day ? <p className="text-sm font-medium text-foreground/85 first-letter:uppercase">{day}</p> : null}
        {n.body ? <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-foreground/85">{n.body}</p> : null}
        <p className="mt-1 text-sm text-foreground/75">
          {[n.author, formatDate(argentinaDate(Date.parse(n.createdAt)), { day: "numeric", month: "long" })].filter(Boolean).join(", ")}
        </p>
      </div>
      {children}
    </li>
  );
}

/** Los avisos vigentes. Instructores y administradores los publican desde acá. */
export function NoticeBoard({ now, notices, staff, onChange }: { now: number; notices: Notice[] | null; staff: StaffApi | null; onChange: (notices: Notice[]) => void }) {
  const [editing, setEditing] = useState<Notice | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(toDraft());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const today = argentinaDate(now);
  const shown = currentNotices(notices ?? [], today);

  useEffect(() => {
    if (editing && !dialog.current?.open) dialog.current?.showModal();
  }, [editing]);

  const open = (n: Notice | "new") => {
    setDraft(toDraft(n === "new" ? undefined : n));
    setError(null);
    setEditing(n);
  };
  const run = async (path: string, opts: Parameters<typeof apiRequest>[2]) => {
    if (!staff) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await apiRequest<Notice[]>(`${staff.backendBaseUrl}/notices${path}`, staff.accessToken, opts));
      setEditing(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    const body = {
      kind: draft.kind,
      title: draft.title.trim(),
      body: draft.body.trim() || null,
      date: draft.date || null,
      time: draft.kind === "actividad" ? draft.time : null,
    };
    run(editing === "new" ? "" : `/${(editing as Notice).id}`, { method: editing === "new" ? "POST" : "PUT", body });
  };
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <section id="avisos" aria-labelledby="avisos-titulo" className="mb-10 scroll-mt-28">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="avisos-titulo" className="text-xl font-semibold tracking-tight text-foreground">
          Avisos
        </h3>
        {staff ? (
          <button type="button" className={primary} onClick={() => open("new")}>
            Publicar aviso
          </button>
        ) : null}
      </div>
      {shown.length ? (
        <ul className="mt-3 divide-y divide-foreground/10 border-y border-foreground/10">
          {shown.map((n) => (
            <NoticeItem key={n.id} notice={n}>
              {staff ? (
                <div className="flex gap-2">
                  <button type="button" className={button} disabled={busy} aria-label={`Editar: ${n.title}`} onClick={() => open(n)}>
                    Editar
                  </button>
                  <button
                    type="button"
                    className={button}
                    disabled={busy}
                    aria-label={`Quitar: ${n.title}`}
                    onClick={() => {
                      if (confirm(`¿Quitar "${n.title}"?`)) run(`/${n.id}`, { method: "DELETE" });
                    }}
                  >
                    Quitar
                  </button>
                </div>
              ) : null}
            </NoticeItem>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-foreground/85">{notices ? "No hay avisos por ahora." : "No pudimos traer los avisos. Probá de nuevo en un minuto."}</p>
      )}
      {error && !editing ? (
        <p role="alert" className="mt-3 text-sm font-semibold text-reserve">
          {error}
        </p>
      ) : null}

      {editing ? (
        <dialog
          ref={dialog}
          aria-labelledby="aviso-form"
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) setEditing(null);
          }}
          className="m-auto max-h-[90dvh] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-foreground/15 bg-background p-5 text-foreground backdrop:bg-black/70 sm:p-6"
        >
          <h4 id="aviso-form" className="text-lg font-semibold">
            {editing === "new" ? "Publicar aviso" : "Editar aviso"}
          </h4>
          <form onSubmit={save} className="mt-4 grid gap-4 text-sm font-medium">
            <fieldset>
              <legend>Qué querés avisar</legend>
              <div className="mt-2 grid gap-2">
                {KINDS.map((k) => (
                  <label key={k.id} className={cn("flex cursor-pointer items-start gap-3 rounded-xl border p-3", draft.kind === k.id ? "border-foreground/60 bg-foreground/5" : "border-foreground/15")}>
                    <input type="radio" name="tipo" className="mt-1" checked={draft.kind === k.id} onChange={() => set({ kind: k.id })} />
                    <span>
                      {k.label}
                      <span className="block font-normal text-foreground/75">{k.help}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label>
              Título
              <input required maxLength={80} value={draft.title} onChange={(e) => set({ title: e.target.value })} className={cn(control, "h-11")} />
            </label>
            <label>
              Detalle (opcional)
              <textarea maxLength={600} rows={4} value={draft.body} onChange={(e) => set({ body: e.target.value })} className={cn(control, "py-2 font-normal")} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                {draft.kind === "aviso" ? "Mostrar hasta (opcional)" : "Día"}
                <input type="date" required={draft.kind !== "aviso"} min={editing === "new" ? today : undefined} value={draft.date} onChange={(e) => set({ date: e.target.value })} className={cn(control, "h-11")} />
              </label>
              {draft.kind === "actividad" ? (
                <label>
                  Hora de Argentina
                  <input type="time" required value={draft.time} onChange={(e) => set({ time: e.target.value })} className={cn(control, "h-11")} />
                </label>
              ) : null}
            </div>
            {error ? (
              <p role="alert" className="font-semibold text-reserve">
                {error}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <button type="button" className={button} disabled={busy} onClick={() => setEditing(null)}>
                Cancelar
              </button>
              <button type="submit" className={primary} disabled={busy}>
                {busy ? "Guardando…" : editing === "new" ? "Publicar" : "Guardar"}
              </button>
            </div>
          </form>
        </dialog>
      ) : null}
    </section>
  );
}
