import { MembersOnly } from "@/components/auth/MembersOnly";
import { CalendarView } from "@/components/calendar/CalendarView";
import { Section } from "@/components/ui/Section";
import { currentApi, fetchNotices, fetchSessions, memberAccess } from "@/lib/member-access";
import { SEASON_START, argentinaDate, formatDate } from "@/lib/schedule";

export const metadata = { title: "Calendario | Compañía Easy" };
export const maxDuration = 60;

type ServerSession = { id: number; fecha: string; mision: string; jugadores: unknown[] };

export default async function CalendarioPage() {
  const access = await memberAccess();
  if (access !== "member") return <MembersOnly title="Calendario" access={access} />;

  const [sessions, notices, api] = await Promise.all([fetchSessions<ServerSession>(), fetchNotices(), currentApi()]);
  const now = new Date().getTime();
  const today = argentinaDate(now);
  const back = today < SEASON_START ? ` Volvemos el ${formatDate(SEASON_START, { weekday: "long", day: "numeric", month: "long" })}.` : "";

  return (
    <Section title="Calendario" subtitle={`Misiones los miércoles y viernes, entrenamiento sábado o domingo.${back}`}>
      <CalendarView
        now={now}
        sessions={(sessions ?? []).map((s) => ({ id: s.id, fecha: s.fecha, mision: s.mision, presentes: s.jugadores.length }))}
        initialNotices={notices}
        staff={api && (api.role === "super_admin" || api.role === "formacion") ? api : null}
      />
    </Section>
  );
}
