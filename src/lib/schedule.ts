// Calendario de la Compañía. Para cambiar días, horario o arranque, editar solo esto.
export const SEASON_START = "2027-01-06"; // primera misión del año
export const START_TIME = "22:00"; // hora de Argentina
const DURATION_MIN = 150;
const UTC_OFFSET = "-03:00"; // Argentina no cambia la hora

export type EventKind = "mision" | "entrenamiento";
export type ScheduledEvent = { date: string; kind: EventKind; start: number; end: number };

// 0 = domingo. El entrenamiento se hace uno de los dos días del fin de semana.
const DAYS: Record<number, EventKind | undefined> = {
  0: "entrenamiento",
  3: "mision",
  5: "mision",
  6: "entrenamiento",
};

export const WEEKLY_MISSIONS = Object.values(DAYS).filter((k) => k === "mision").length;

export const EVENT_LABEL: Record<EventKind, string> = {
  mision: "Misión",
  entrenamiento: "Entrenamiento",
};

const DAY_MS = 86_400_000;

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T12:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** Fecha (AAAA-MM-DD) en Argentina para un instante dado. */
export const argentinaDate = (now: number) => new Date(now - 3 * 3_600_000).toISOString().slice(0, 10);

export function eventOn(date: string): ScheduledEvent | null {
  const kind = DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];
  if (!kind || date < SEASON_START) return null;
  const start = Date.parse(`${date}T${START_TIME}:00${UTC_OFFSET}`);
  return { date, kind, start, end: start + DURATION_MIN * 60_000 };
}

/** Próxima fecha; si hay una en curso, devuelve esa. */
export function nextEvent(now: number, only?: EventKind): ScheduledEvent {
  // Desde ayer: una misión puede terminar pasada la medianoche.
  let date = addDays(argentinaDate(now), -1);
  if (date < SEASON_START) date = SEASON_START;
  for (;;) {
    const event = eventOn(date);
    if (event && (!only || event.kind === only) && event.end > now) return event;
    date = addDays(date, 1);
  }
}

export const nextMission = (now: number) => nextEvent(now, "mision");

export const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("es-AR", { ...options, timeZone: "UTC" });
