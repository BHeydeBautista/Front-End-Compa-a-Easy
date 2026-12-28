"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Medal } from "@/components/campaigns/Medal";
import { apiRequest } from "@/lib/api-client";
import { STATE_LABEL, campaignDates, campaignState, type Campaign, type CampaignState, type CampaignsOverview, type Emblem } from "@/lib/campaigns";
import { cn } from "@/lib/utils";
import type { AdminMember } from "./member-types";

type Draft = Record<"name" | "map" | "description" | "mission" | "startsOn" | "endsOn", string> & { emblem: Emblem; state: CampaignState };

const EMBLEMS: { id: Emblem; label: string }[] = [
  { id: "spartan", label: "Casco espartano" },
  { id: "kraken", label: "Kraken" },
  { id: "estrella", label: "Estrella" },
];

const toDraft = (c?: Campaign): Draft => ({
  name: c?.name ?? "",
  map: c?.map ?? "",
  description: c?.description ?? "",
  mission: c?.mission ?? "",
  startsOn: c?.startsOn ?? "",
  endsOn: c?.endsOn ?? "",
  emblem: c?.emblem ?? "estrella",
  state: c ? campaignState(c) : "curso",
});

const control =
  "mt-1.5 h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40";
const button =
  "inline-flex h-11 items-center justify-center rounded-full border border-foreground/15 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 disabled:opacity-50";
const primary = cn(button, "border-transparent bg-foreground text-background hover:bg-foreground/90");

function Dialog({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[90dvh] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-foreground/15 bg-background p-5 text-foreground backdrop:bg-black/70 sm:p-6"
    >
      <h3 className="text-lg font-semibold">{label}</h3>
      {children}
    </dialog>
  );
}

/** Alta y edición de campañas, y entrega de medallas. */
export function CampaignsManager({ members, backendBaseUrl, accessToken }: { members: AdminMember[]; backendBaseUrl: string; accessToken: string }) {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);
  const [editing, setEditing] = useState<Campaign | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(toDraft());
  const [awarding, setAwarding] = useState<Campaign | null>(null);
  const [chosen, setChosen] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const call = <T,>(path: string, opts?: Parameters<typeof apiRequest>[2]) => apiRequest<T>(`${backendBaseUrl}${path}`, accessToken, opts);
  const load = async () => setCampaigns((await call<CampaignsOverview>("/campaigns")).campanas);

  useEffect(() => {
    let live = true;
    apiRequest<CampaignsOverview>(`${backendBaseUrl}/campaigns`, accessToken)
      .then((o) => live && setCampaigns(o.campanas))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [backendBaseUrl, accessToken]);

  const run = async (action: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      await load();
      if (done) setNotice(done);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const openForm = (c: Campaign | "new") => {
    setError(null);
    setDraft(toDraft(c === "new" ? undefined : c));
    setEditing(c);
  };
  const openMedals = (c: Campaign) => {
    setError(null);
    setNotice(null);
    setChosen(new Set(c.medallas));
    setAwarding(c);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    // Vacío es "sin dato": el servidor lo guarda en blanco.
    const { state, ...values } = draft;
    const body = {
      ...Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim() || null])),
      endsOn: state === "terminada" ? draft.endsOn : null,
      suspended: state === "suspendida",
    };
    const id = editing !== "new" && editing ? editing.id : null;
    const ok = await run(() => call(id ? `/campaigns/${id}` : "/campaigns", { method: id ? "PATCH" : "POST", body }), "Campaña guardada.");
    if (ok) setEditing(null);
  };

  const suggest = async () => {
    if (!awarding) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const rows = await call<{ userId: number; misiones: number }[]>(`/campaigns/${awarding.id}/attendees`);
      setChosen((prev) => new Set([...prev, ...rows.map((r) => r.userId)]));
      setNotice(rows.length ? `${rows.length} jugaron en esas fechas.` : "No hay asistencias registradas en esas fechas: marcalos a mano.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const people = members
    .filter((m) => !m.deletedAt && (m.rank || chosen.has(m.id)))
    .sort((a, b) => (a.publicName ?? a.name).localeCompare(b.publicName ?? b.name, "es"));

  const messages = (
    <div className="mt-4 empty:hidden">
      {error ? <p role="alert" className="text-sm font-semibold text-reserve">{error}</p> : null}
      {notice ? <p role="status" className="text-sm font-semibold text-foreground/85">{notice}</p> : null}
    </div>
  );
  const field = (key: Exclude<keyof Draft, "emblem" | "state">, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <label className="block text-sm font-medium text-foreground/85">
      {label}
      <input {...props} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} className={control} />
      {hint ? <span className="mt-1.5 block font-normal text-foreground/70">{hint}</span> : null}
    </label>
  );

  return (
    <section aria-labelledby="campanas-titulo" className="rounded-2xl border border-foreground/10 bg-background/70 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="campanas-titulo" className="text-lg font-semibold text-foreground">
            Campañas y medallas
          </h2>
          <p className="mt-1 text-sm text-foreground/75">Cuando una campaña pasa a Terminada ya se pueden dar sus medallas.</p>
        </div>
        <button type="button" className={primary} onClick={() => openForm("new")}>
          Nueva campaña
        </button>
      </div>
      {editing || awarding ? null : messages}

      {campaigns === null ? (
        error ? null : <p className="mt-6 text-sm text-foreground/75">Cargando campañas…</p>
      ) : campaigns.length ? (
        <ul className="mt-5 divide-y divide-foreground/10 border-y border-foreground/10">
          {campaigns.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-4 py-4">
              <Medal emblem={c.emblem} earned={Boolean(c.endsOn)} className="h-14 w-11 shrink-0" />
              <div className="min-w-52 flex-1">
                <p className="text-base font-semibold text-foreground">{c.name}</p>
                <p className="text-sm text-foreground/75">
                  {[STATE_LABEL[campaignState(c)], c.map, campaignDates(c), c.endsOn ? `${c.medallas.length} con medalla` : null].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {c.endsOn ? (
                  <button type="button" className={primary} disabled={busy} onClick={() => openMedals(c)}>
                    Dar medallas
                  </button>
                ) : null}
                <button type="button" className={button} disabled={busy} onClick={() => openForm(c)}>
                  Editar
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-foreground/75">Todavía no hay campañas cargadas.</p>
      )}

      {editing ? (
        <Dialog label={editing === "new" ? "Nueva campaña" : `Editar ${editing.name}`} onClose={() => !busy && setEditing(null)}>
          <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2">
            {field("name", "Nombre", { required: true, maxLength: 60 })}
            {field("map", "Mapa", { maxLength: 60, placeholder: "Altis" })}
            {field("startsOn", "Empezó", { type: "date" })}
            <label className="block text-sm font-medium text-foreground/85">
              Estado
              <select value={draft.state} onChange={(e) => setDraft({ ...draft, state: e.target.value as CampaignState })} className={control}>
                {Object.entries(STATE_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {draft.state === "terminada" ? field("endsOn", "Terminó", { type: "date", required: true }) : null}
            <div className="sm:col-span-2">
              {field("mission", "Misión en el servidor", { maxLength: 80, placeholder: "Kraken" }, "El nombre del .pbo sin el mapa. Así se le suman las misiones jugadas.")}
            </div>
            <label className="block text-sm font-medium text-foreground/85 sm:col-span-2">
              Descripción
              <textarea value={draft.description} maxLength={400} rows={3} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={cn(control, "h-auto py-2")} />
            </label>
            <fieldset className="sm:col-span-2">
              <legend className="text-sm font-medium text-foreground/85">Medalla</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {EMBLEMS.map((e) => (
                  <label
                    key={e.id}
                    className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-foreground/15 p-3 text-center text-sm has-checked:border-leader has-checked:bg-foreground/10 has-focus-visible:ring-2 has-focus-visible:ring-foreground/40"
                  >
                    <input type="radio" name="emblema" className="sr-only" checked={draft.emblem === e.id} onChange={() => setDraft({ ...draft, emblem: e.id })} />
                    <Medal emblem={e.id} className="h-16 w-12" />
                    {e.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="sm:col-span-2">
              {messages}
              <div className="mt-2 flex flex-wrap justify-end gap-2">
                {editing !== "new" ? (
                  <button
                    type="button"
                    className={cn(button, "mr-auto text-reserve")}
                    disabled={busy}
                    onClick={async () => {
                      const extra = editing.medallas.length ? ` y las ${editing.medallas.length} medallas que dio` : "";
                      if (!confirm(`¿Borrar la campaña ${editing.name}${extra}? No se puede deshacer.`)) return;
                      if (await run(() => call(`/campaigns/${editing.id}`, { method: "DELETE" }), "Campaña borrada.")) setEditing(null);
                    }}
                  >
                    Borrar
                  </button>
                ) : null}
                <button type="button" className={button} disabled={busy} onClick={() => setEditing(null)}>
                  Cancelar
                </button>
                <button type="submit" className={primary} disabled={busy}>
                  {busy ? "Guardando…" : "Guardar"}
                </button>
              </div>
            </div>
          </form>
        </Dialog>
      ) : null}

      {awarding ? (
        <Dialog label={`Medalla de ${awarding.name}`} onClose={() => !busy && setAwarding(null)}>
          <p className="mt-1 text-sm text-foreground/75">Marcá a quienes la ganaron. Aparece en su perfil al guardar.</p>
          {awarding.startsOn ? (
            <button type="button" className={cn(button, "mt-4")} disabled={busy} onClick={suggest}>
              Marcar a quienes jugaron
            </button>
          ) : null}
          <ul className="mt-4 grid max-h-[45dvh] gap-x-4 overflow-y-auto sm:grid-cols-2">
            {people.map((m) => (
              <li key={m.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-foreground hover:bg-foreground/10">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-[var(--leader)]"
                    checked={chosen.has(m.id)}
                    onChange={(e) => {
                      const next = new Set(chosen);
                      if (e.target.checked) next.add(m.id);
                      else next.delete(m.id);
                      setChosen(next);
                    }}
                  />
                  {m.publicName ?? m.name}
                </label>
              </li>
            ))}
          </ul>
          {messages}
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className={button} disabled={busy} onClick={() => setAwarding(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className={primary}
              disabled={busy}
              onClick={async () => {
                const userIds = [...chosen];
                if (await run(() => call(`/campaigns/${awarding.id}/medals`, { method: "POST", body: { userIds } }), "Medallas guardadas.")) setAwarding(null);
              }}
            >
              {busy ? "Guardando…" : `Guardar (${chosen.size})`}
            </button>
          </div>
        </Dialog>
      ) : null}
    </section>
  );
}
