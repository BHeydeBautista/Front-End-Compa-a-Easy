import Link from "next/link";
import { MonthCalendar } from "@/components/calendar/MonthCalendar";
import { Section } from "@/components/ui/Section";
import { MembersOnly } from "@/components/auth/MembersOnly";
import { fetchSessions, memberAccess } from "@/lib/member-access";
import { SEASON_START, argentinaDate, formatDate } from "@/lib/schedule";

export const metadata = { title: "Calendario | Compañía Easy" };
export const maxDuration = 60;

type ServerSession = { id: number; fecha: string; mision: string; jugadores: unknown[] };

export default async function CalendarioPage() {
  const access = await memberAccess();
  if (access !== "member") return <MembersOnly title="Calendario" access={access} />;

  const sessions = await fetchSessions<ServerSession>();
  const today = argentinaDate(new Date().getTime());

  return (
    <Section
      title="Calendario"
      subtitle="Misiones los miércoles y viernes, entrenamiento sábado o domingo. Horario de Argentina."
    >
      {today < SEASON_START ? (
        <p className="mb-6 text-sm text-foreground/85">
          Volvemos el {formatDate(SEASON_START, { weekday: "long", day: "numeric", month: "long" })}.
        </p>
      ) : null}
      <MonthCalendar
        today={today}
        initialMonth={(today < SEASON_START ? SEASON_START : today).slice(0, 7)}
        sessions={(sessions ?? []).map((s) => ({
          id: s.id,
          fecha: s.fecha,
          mision: s.mision,
          presentes: s.jugadores.length,
        }))}
      />
      <Link
        href="/asistencias"
        className="mt-6 inline-block text-sm font-semibold text-foreground underline underline-offset-4"
      >
        Ver asistencias de las misiones jugadas
      </Link>
    </Section>
  );
}
