import Link from "next/link";
import { MembersOnly } from "@/components/auth/MembersOnly";
import { ArmaUnitCard } from "@/components/members/ArmaUnitCard";
import { AutoRefresh } from "@/components/servers/AutoRefresh";
import { Section } from "@/components/ui/Section";
import { campaignOf, mapName } from "@/lib/campaigns";
import { currentApi, fetchArmaUnit, fetchCampaigns, fetchSessions, memberAccess } from "@/lib/member-access";
import { formatDate } from "@/lib/schedule";

export const metadata = { title: "Servidores | Compañía Easy" };
export const maxDuration = 60;

type Session = { id: number; fecha: string; mision: string; mapa: string; minutos: number; jugadores: unknown[] };

const time = (at: string) =>
  new Date(at).toLocaleString("es-AR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "America/Argentina/Buenos_Aires" });
const duration = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`);

function Status({ on, children }: { on: boolean | null; children: string }) {
  return (
    <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
      <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${on ? "bg-emerald-500" : on === false ? "bg-reserve" : "bg-foreground/30"}`} />
      {children}
    </p>
  );
}

const card = "rounded-2xl border border-foreground/10 bg-background/70 p-5 sm:p-6";

export default async function ServidoresPage() {
  const access = await memberAccess();
  if (access !== "member") return <MembersOnly title="Servidores" access={access} />;

  const [overview, sessions, unit, api] = await Promise.all([fetchCampaigns(true), fetchSessions<Session>(), fetchArmaUnit(), currentApi()]);
  const live = overview?.servidor ?? null;
  const mission = live?.online ? live.mission : null;
  const campaign = overview ? campaignOf(overview.campanas, mission) : undefined;
  const voice = live?.teamspeak ?? null;
  const facts: [string, string][] = mission
    ? [
        ["Misión", mission],
        ...(campaign ? [["Campaña", campaign.name] as [string, string]] : []),
        ...(live!.map ? [["Mapa", mapName(live!.map)] as [string, string]] : []),
      ]
    : [];

  return (
    <Section title="Servidores" subtitle="Cómo están ahora el servidor de Arma 3 y el TeamSpeak. Se actualiza solo.">
      <AutoRefresh />
      {overview ? null : (
        <p role="alert" className="mb-6 text-base text-foreground/85">
          El servidor de la página no contestó. Probá de nuevo en un minuto.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="arma-titulo" className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="arma-titulo" className="text-lg font-semibold text-foreground">Arma 3</h3>
            <Status on={live ? live.online : null}>{!live ? "Sin señal" : !live.online ? "Apagado" : mission ? "En línea" : "En línea, sin misión"}</Status>
          </div>
          {mission ? (
            <>
              <p className="mt-5 text-4xl font-semibold tabular-nums tracking-tight text-foreground">
                {live!.players}
                <span className="text-xl font-medium text-foreground/75"> de {live!.slots} jugando</span>
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
                <div className="h-full rounded-full bg-leader" style={{ width: `${live!.slots ? Math.min(100, (live!.players / live!.slots) * 100) : 0}%` }} />
              </div>
              <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
                {facts.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-sm text-foreground/75">{label}</dt>
                    <dd className="text-base font-semibold text-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <p className="mt-4 text-sm leading-6 text-foreground/85">
              {live ? "Cuando haya una misión cargada, la vas a ver acá." : "La computadora del servidor no está informando. Puede estar apagada o sin internet."}
            </p>
          )}
        </section>

        <section aria-labelledby="ts-titulo" className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="ts-titulo" className="text-lg font-semibold text-foreground">TeamSpeak</h3>
            <Status on={voice}>{voice === null ? "Sin señal" : voice ? "En línea" : "Apagado"}</Status>
          </div>
          {voice && live?.talking != null ? (
            <p className="mt-5 text-4xl font-semibold tabular-nums tracking-tight text-foreground">
              {live.talking}
              <span className="text-xl font-medium text-foreground/75"> {live.talking === 1 ? "conectado" : "conectados"}</span>
            </p>
          ) : null}
          <p className="mt-4 text-sm leading-6 text-foreground/85">Los rangos y cursos de la página se ponen solos cuando entrás.</p>
        </section>
      </div>
      {overview?.ultimaSenal ? <p className="mt-3 text-sm text-foreground/75">Última señal: {time(overview.ultimaSenal)} (Argentina).</p> : null}

      {unit && api ? (
        <div className="mt-8">
          <ArmaUnitCard initial={unit} api={api} />
        </div>
      ) : null}

      <div className="mt-12 flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="text-xl font-semibold tracking-tight text-foreground">Últimas sesiones</h3>
        <Link href="/asistencias" className="text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
          Ver asistencias
        </Link>
      </div>
      {sessions?.length ? (
        <ul className="mt-4 divide-y divide-foreground/10 border-y border-foreground/10">
          {sessions.slice(0, 5).map((s) => (
            <li key={s.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
              <p className="text-base font-semibold text-foreground">
                {s.mision} <span className="text-sm font-normal text-foreground/75">en {mapName(s.mapa)}</span>
              </p>
              <p className="text-sm tabular-nums text-foreground/85">
                {formatDate(s.fecha, { weekday: "long", day: "numeric", month: "long" })} · {duration(s.minutos)} · {s.jugadores.length} presentes
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-foreground/85">{sessions ? "Todavía no hay sesiones registradas." : "No pudimos traer las sesiones."}</p>
      )}
    </Section>
  );
}
