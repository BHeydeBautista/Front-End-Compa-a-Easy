// Avisos que publican instructores y administradores (GET /notices, solo integrantes).
export type NoticeKind = "aviso" | "actividad" | "suspension";
export type Notice = {
  id: number;
  kind: NoticeKind;
  title: string;
  body: string | null;
  /** Día de la actividad o de lo suspendido; en un aviso, hasta cuándo se muestra. */
  date: string | null;
  /** Hora de Argentina, solo en las actividades. */
  time: string | null;
  author: string | null;
  createdAt: string;
};

export const KIND_LABEL: Record<NoticeKind, string> = { aviso: "Aviso", actividad: "Actividad", suspension: "Se suspende" };

/** Los que todavía sirven: se van solos al pasar su día. */
export const currentNotices = (notices: Notice[], today: string) => notices.filter((n) => !n.date || n.date >= today);

const SEEN = "avisos-vistos";
export const SEEN_EVENT = "avisos-vistos";

export const lastSeenNotice = () => {
  try {
    return Number(localStorage.getItem(SEEN)) || 0;
  } catch {
    return 0;
  }
};

export function markNoticesSeen(notices: Notice[]) {
  const last = Math.max(0, ...notices.map((n) => n.id));
  if (last <= lastSeenNotice()) return;
  try {
    localStorage.setItem(SEEN, String(last));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(SEEN_EVENT));
}
