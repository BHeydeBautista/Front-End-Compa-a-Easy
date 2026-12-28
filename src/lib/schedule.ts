import type { Notice } from "@/lib/notices";

// Calendario de la Compañía. Para cambiar días, horario o arranque, editar solo esto.
// Las actividades sueltas y las suspensiones se cargan como avisos desde la página.
export const SEASON_START = "2027-01-06"; // primera misión del año
export const START_TIME = "22:00"; // hora de Argentina
const DURATION_MIN = 150;
const UTC_OFFSET = "-03:00"; // Argentina no cambia la hora

export type EventKind = "mision" | "entrenamiento" | "actividad";
export type ScheduledEvent = { date: string; time: string; kind: EventKind; title: string; body: string | null; start: number; end: number };

// 0 = domingo. El entrenamiento se hace uno de los dos días del fin de semana.
const DAYS: Record<number, "mision" | "entrenamiento" | undefined> = {
  0: "entrenamiento",
  3: "mision",
  5: "mision",
  6: "entrenamiento",
};

export const WEEKLY_MISSIONS = Object.values(DAYS).filter((k) => k === "mision").length;

const EVENT_LABEL = { mision: "Misión", entrenamiento: "Entrenamiento" };

const DAY_MS = 86_400_000;

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T12:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** Fecha (AAAA-MM-DD) en Argentina para un instante dado. */
export const argentinaDate = (now: number) => new Date(now - 3 * 3_600_000).toISOString().slice(0, 10);

function event(date: string, time: string, kind: EventKind, title: string, body: string | null): ScheduledEvent {
  const start = Date.parse(`${date}T${time}:00${UTC_OFFSET}`);
  return { date, time, kind, title, body, start, end: start + DURATION_MIN * 60_000 };
}

export const suspensionOn = (date: string, notices: Notice[]) => notices.find((n) => n.kind === "suspension" && n.date === date);

/** Lo previsto para un día: lo de siempre, salvo que se suspenda, más las actividades cargadas. */
export function eventsOn(date: string, notices: Notice[] = []): ScheduledEvent[] {
  const kind = date < SEASON_START || suspensionOn(date, notices) ? undefined : DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];
  return [
    ...(kind ? [event(date, START_TIME, kind, EVENT_LABEL[kind], null)] : []),
    ...notices.filter((n) => n.kind === "actividad" && n.date === date).map((n) => event(date, n.time ?? START_TIME, "actividad", n.title, n.body)),
  ].sort((a, b) => a.start - b.start);
}

/** Las próximas fechas; si hay una en curso, va primera. */
export function nextEvents(now: number, notices: Notice[], count: number, only?: EventKind): ScheduledEvent[] {
  const found: ScheduledEvent[] = [];
  // Desde ayer: una misión puede terminar pasada la medianoche.
  for (let date = addDays(argentinaDate(now), -1); found.length < count; date = addDays(date, 1)) {
    found.push(...eventsOn(date, notices).filter((e) => (!only || e.kind === only) && e.end > now));
  }
  return found.slice(0, count);
}

export const nextEvent = (now: number, notices: Notice[] = [], only?: EventKind) => nextEvents(now, notices, 1, only)[0];

export const localTime = (at: number) => new Date(at).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("es-AR", { ...options, timeZone: "UTC" });
