"use client";

import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import type { CompanySheets } from "@/lib/company";
import { DEPUTY, LEADER, MEMBER, bestTeams, isActive, ranked, slotId, structureTeams, teamSlots, type Advice, type Candidate, type Slot } from "@/lib/team-advice";
import { key } from "@/lib/text-key";
import { cn } from "@/lib/utils";
import { teamNames, type AdminMember } from "./member-types";

/** Quién ocupa cada puesto y quién está en el equipo sin puesto fijo. */
type Plan = { posts: Record<string, number>; extras: Record<number, string> };

const MORE_TEAMS = ["Equipo Alfa 1-2", "Equipo Bravo 1-2", "Equipo Alfa 1-3", "Equipo Bravo 1-3"];
const button =
  "inline-flex h-11 items-center justify-center rounded-full border border-foreground/20 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-50";
const primary = cn(button, "border-transparent bg-foreground text-background hover:bg-foreground/90");
const control =
  "h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40";

const reasons = (a: Advice) => [...a.good, ...a.bad].join(", ");

export function TeamBuilder({
  members,
  backendBaseUrl,
  accessToken,
  onSaved,
}: {
  members: AdminMember[];
  backendBaseUrl: string;
  accessToken: string;
  onSaved: () => Promise<void> | void;
}) {
  const [sheets, setSheets] = useState<CompanySheets | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const [keepLeaders, setKeepLeaders] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  useEffect(() => {
    let live = true;
    apiRequest<{ compania: CompanySheets | null }>(`${backendBaseUrl}/public/company`, accessToken)
      .then((r) => live && setSheets(r.compania ?? {}))
      .catch((e: Error) => live && setMessage({ text: e.message, error: true }));
    return () => {
      live = false;
    };
  }, [backendBaseUrl, accessToken]);

  const people = useMemo<Candidate[]>(() => {
    const command = new Map<string, string>();
    for (const p of sheets?.organigrama ?? []) {
      const top = key(p.unidad) === "mando" || (key(p.unidad) === "fenix" && !key(p.sub).startsWith("equipo"));
      if (top && p.nombre && p.puesto && !command.has(key(p.nombre))) command.set(key(p.nombre), p.puesto.toLowerCase());
    }
    return members
      .filter((m) => !m.deletedAt && (m.rosterKey || m.team) && m.rankId)
      .map((m) => ({
        id: m.id,
        name: m.publicName || m.name,
        rank: m.rank?.name ?? null,
        // Mismo orden que los grados que piden los puestos (los de la planilla).
        order: sheets?.grados?.find((g) => key(g.nombre) === key(m.rank?.name) && g.division === (m.division ?? "fenix"))?.orden ?? 0,
        division: m.division ?? null,
        situation: m.progress?.situacion ?? "",
        missions: m.missionAttendanceCount ?? 0,
        courses: (m.approvedCourses ?? []).flatMap((a) => (a.course ? [a.course.code] : [])),
        team: m.team ?? null,
        post: m.teamRole ?? null,
        command: command.get(key(m.rosterKey ?? m.name)) ?? command.get(key(m.name)) ?? null,
      }));
  }, [members, sheets]);

  if (!sheets) {
    return (
      <p role={message ? "alert" : "status"} className="mt-6 text-sm text-foreground/85">
        {message?.text ?? "Cargando los equipos…"}
      </p>
    );
  }

  const teams = [...new Map([...structureTeams(sheets), ...teamNames(members), ...added].map((t) => [key(t), t])).values()];
  const slots = teams.flatMap((t) => teamSlots(sheets, t));
  const grades = sheets.grados ?? [];

  const saved: Plan = { posts: {}, extras: {} };
  for (const c of people) {
    if (!c.team) continue;
    const slot = slots.find((s) => s.id === slotId(c.team!, c.post ?? ""));
    if (slot && !(slot.id in saved.posts)) saved.posts[slot.id] = c.id;
    else saved.extras[c.id] = teams.find((t) => key(t) === key(c.team)) ?? c.team;
  }
  const current = plan ?? saved;

  const placeOf = (p: Plan, id: number) => {
    const slot = slots.find((s) => p.posts[s.id] === id);
    if (slot) return { team: slot.team, teamRole: slot.post };
    return p.extras[id] ? { team: p.extras[id], teamRole: MEMBER } : { team: null, teamRole: null };
  };
  const changes = people
    .map((c) => ({ c, to: placeOf(current, c.id), from: placeOf(saved, c.id) }))
    .filter(({ to, from }) => key(to.team) !== key(from.team) || key(to.teamRole) !== key(from.teamRole));

  const edit = (next: Plan) => {
    setPlan(next);
    setMessage(null);
  };
  const without = (p: Plan, id: number): Plan => ({
    posts: Object.fromEntries(Object.entries(p.posts).filter(([, who]) => who !== id)),
    extras: Object.fromEntries(Object.entries(p.extras).filter(([who]) => Number(who) !== id)),
  });
  /** Quien estaba en el puesto no se pierde: queda como integrante del mismo equipo. */
  const put = (slot: Slot, id: number | null) => {
    const before = current.posts[slot.id];
    if (id === (before ?? null)) return;
    const next = id === null ? { posts: { ...current.posts }, extras: { ...current.extras } } : without(current, id);
    delete next.posts[slot.id];
    if (id !== null) next.posts[slot.id] = id;
    if (before !== undefined) next.extras[before] = slot.team;
    edit(next);
  };
  const recommend = () => {
    const fixed = keepLeaders ? Object.fromEntries(slots.filter((s) => (s.post === LEADER || s.post === DEPUTY) && current.posts[s.id] !== undefined).map((s) => [s.id, current.posts[s.id]])) : {};
    const posts = bestTeams(people, slots, grades, fixed);
    const placed = new Set(Object.values(posts));
    edit({ posts, extras: Object.fromEntries(Object.entries(current.extras).filter(([id]) => !placed.has(Number(id)))) });
  };
  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await apiRequest(`${backendBaseUrl}/users/teams`, accessToken, {
        method: "PUT",
        body: { members: changes.map(({ c, to }) => ({ userId: c.id, ...to })) },
      });
      await onSaved();
      setPlan(null);
      setMessage({ text: "Equipos guardados. En Organización se ven en un minuto.", error: false });
    } catch (e) {
      setMessage({ text: (e as Error).message, error: true });
    } finally {
      setBusy(false);
    }
  };

  const name = (id: number) => people.find((c) => c.id === id)?.name ?? "";
  const busyIds = new Set([...Object.values(current.posts), ...Object.keys(current.extras).map(Number)]);
  const free = people.filter((c) => !busyIds.has(c.id) && isActive(c) && !c.command && (c.division ?? "fenix") === "fenix");
  const nextTeam = MORE_TEAMS.find((t) => !teams.some((x) => key(x) === key(t)));

  return (
    <section aria-labelledby="equipos-titulo" className="mt-6">
      <h2 id="equipos-titulo" className="text-lg font-semibold text-foreground">
        Equipos de fuego
      </h2>
      <p className="mt-1 max-w-prose text-sm leading-6 text-foreground/85">
        Elegí quién va en cada puesto. Las recomendaciones miran el curso y el grado que pide la planilla, la asistencia y si la persona está activa. Nada cambia hasta que guardes.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className={button} disabled={busy} onClick={recommend}>
          Recomendar equipos completos
        </button>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
          <input type="checkbox" className="h-4 w-4" checked={keepLeaders} onChange={(e) => setKeepLeaders(e.target.checked)} />
          Mantener a los líderes y suplentes actuales
        </label>
      </div>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-2">
        {teams.map((team, i) => {
          const own = slots.filter((s) => s.team === team);
          const extras = people.filter((c) => key(current.extras[c.id]) === key(team));
          return (
            <section key={team} aria-label={team} className="rounded-2xl border border-foreground/15 bg-foreground/[0.03] p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-lg font-semibold text-foreground">{team}</h3>
                <p className="text-sm text-foreground/75">Equipo de fuego {i + 1}</p>
              </div>
              <ul className="mt-2 divide-y divide-foreground/10">
                {own.map((slot) => {
                  const options = ranked(people, slot, grades);
                  const chosenId = current.posts[slot.id];
                  const chosen = options.find((o) => o.candidate.id === chosenId);
                  const elsewhere = new Set(Object.entries(current.posts).flatMap(([s, id]) => (s === slot.id ? [] : [id])));
                  const best = options.find((o) => o.score > 0 && !elsewhere.has(o.candidate.id));
                  const field = `puesto-${slot.id.replace(/[^a-z0-9]+/g, "-")}`;
                  return (
                    <li key={slot.id} className="grid gap-x-4 gap-y-2 py-4 sm:grid-cols-[11rem_1fr]">
                      <label htmlFor={field} className="text-sm">
                        <span className="block font-semibold text-foreground">{slot.post}</span>
                        <span className="text-foreground/75">Pide {[slot.course, slot.grade].filter(Boolean).join(" y ")}</span>
                      </label>
                      <div className="min-w-0">
                        <select id={field} className={control} value={chosenId ?? ""} disabled={busy} onChange={(e) => put(slot, Number(e.target.value) || null)}>
                          <option value="">Vacante</option>
                          {options.map((o) => (
                            <option key={o.candidate.id} value={o.candidate.id}>
                              {o.candidate.name}
                              {o === best ? " (recomendado)" : o.bad.length ? ` (${o.bad.join(", ")})` : ""}
                            </option>
                          ))}
                        </select>
                        {chosen ? (
                          <p className="mt-1.5 text-sm leading-5 text-foreground/85">
                            {chosen.good.join(", ")}
                            {chosen.bad.length ? <span className="font-semibold text-leader">. Ojo: {chosen.bad.join(", ")}</span> : null}
                          </p>
                        ) : null}
                        {/* A quien ya está elegido solo se lo discute con alguien que cumpla todo. */}
                        {best && best !== chosen && (!chosen || !best.bad.length) ? (
                          <p className="mt-1.5 text-sm leading-5 text-foreground/85">
                            Recomendado: <span className="font-semibold text-foreground">{best.candidate.name}</span>, {reasons(best)}.{" "}
                            <button type="button" disabled={busy} onClick={() => put(slot, best.candidate.id)} className="cursor-pointer rounded font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50">
                              Poner a {best.candidate.name}
                            </button>
                          </p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="border-t border-foreground/10 pt-4">
                <h4 className="text-sm font-semibold text-foreground">En el equipo, sin puesto fijo</h4>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {extras.map((c) => (
                    <li key={c.id} className="flex items-center gap-2 rounded-full border border-foreground/15 py-1 pl-4 pr-1 text-sm text-foreground">
                      {c.name}
                      {isActive(c) ? null : <span className="text-foreground/75">(reserva)</span>}
                      <button type="button" disabled={busy} aria-label={`Sacar a ${c.name} de ${team}`} onClick={() => edit(without(current, c.id))} className="h-9 cursor-pointer rounded-full px-3 font-semibold text-foreground/85 hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50">
                        Sacar
                      </button>
                    </li>
                  ))}
                </ul>
                <select
                  aria-label={`Agregar a alguien a ${team}`}
                  className={cn(control, "mt-3 sm:max-w-60")}
                  value=""
                  disabled={busy}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    const next = without(current, id);
                    edit({ ...next, extras: { ...next.extras, [id]: team } });
                  }}
                >
                  <option value="">Agregar al equipo…</option>
                  {people
                    .filter((c) => !extras.includes(c))
                    .map((c) => {
                      const now = placeOf(current, c.id);
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name}
                          {now.team ? ` (${now.team})` : ""}
                        </option>
                      );
                    })}
                </select>
              </div>
            </section>
          );
        })}
      </div>

      {nextTeam ? (
        <button type="button" className={cn(button, "mt-4")} disabled={busy} onClick={() => setAdded((a) => [...a, nextTeam])}>
          Agregar otro equipo
        </button>
      ) : null}

      {free.length ? (
        <p className="mt-5 text-sm leading-6 text-foreground/85">
          <span className="font-semibold text-foreground">Activos sin equipo: </span>
          {free.map((c) => c.name).join(", ")}
        </p>
      ) : null}

      <div className="sticky bottom-0 z-10 mt-6 border-t border-foreground/15 bg-background py-4">
        <p role={message?.error ? "alert" : "status"} className="text-sm leading-6 text-foreground/85">
          {message
            ? message.text
            : changes.length
              ? `Cambios sin guardar: ${changes.map(({ c, to }) => `${name(c.id)} (${to.team ? `${to.team}, ${to.teamRole}` : "sin equipo"})`).join("; ")}.`
              : "Los equipos están como se guardaron."}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={primary} disabled={busy || !changes.length} onClick={save}>
            {busy ? "Guardando…" : "Guardar equipos"}
          </button>
          <button type="button" className={button} disabled={busy || !changes.length} onClick={() => edit(saved)}>
            Descartar
          </button>
        </div>
      </div>
    </section>
  );
}
