import Link from "next/link";
import { MonthCalendar } from "@/components/calendar/MonthCalendar";
import { Section } from "@/components/ui/Section";
import { fetchPublic } from "@/lib/public-backend";
import { memberAccess } from "@/lib/member-access";
import { SEASON_START, argentinaDate, formatDate } from "@/lib/schedule";

export const metadata = { title: "Calendario | Compañía Easy" };
export const maxDuration = 60;

const REASON = {
  guest: "Iniciá sesión con tu cuenta para verlo.",
  outsider: "Tu cuenta todavía no tiene rango. Vas a poder verlo cuando entres como Aspirante.",
  unknown: "No pudimos comprobar tu cuenta. Probá de nuevo en un minuto.",
};

type ServerSession = { id: number; fecha: string; mision: string; jugadores: unknown[] };

export default async function CalendarioPage() {
  const access = await memberAccess();
  if (access !== "member") {
    return (
      <Section title="Calendario" subtitle="Es solo para integrantes de la Compañía.">
        <p className="text-base text-foreground/85">{REASON[access]}</p>
        {access === "guest" ? (
          <Link
            href="/unete"
            className="mt-6 inline-flex h-11 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50"
          >
            Iniciar sesión
          </Link>
        ) : null}
      </Section>
    );
  }

  const sessions = await fetchPublic<ServerSession[]>("/public/sessions", 60);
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
