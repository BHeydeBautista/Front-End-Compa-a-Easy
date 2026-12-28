import Link from "next/link";
import { sheetUrl, type MemberDuties } from "@/lib/company";

const link = "underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground";

/** Rango, equipo y especialidades de la persona, con lo que le toca hacer. */
export function MemberRole({ duties, isSelf }: { duties: MemberDuties; isSelf: boolean }) {
  const { rank, team, posts, areas, specialties } = duties;
  if (!rank && !team && !posts.length && !specialties.length) return null;

  return (
    <section
      aria-labelledby="deberes-titulo"
      className="rounded-2xl border border-foreground/10 bg-background/30 p-6 text-sm leading-6 backdrop-blur supports-[backdrop-filter]:bg-background/20"
    >
      <h2 id="deberes-titulo" className="text-lg font-semibold text-foreground">
        {isSelf ? "Qué te toca hacer" : "Qué hace en la Compañía"}
      </h2>

      {team ? (
        <p className="mt-3 text-foreground/80">
          <Link href="/compania" className={`text-base font-semibold text-foreground ${link}`}>
            {team.name}
          </Link>
          {team.post ? <span className="block">{team.post}</span> : null}
        </p>
      ) : null}

      {rank ? (
        <div className="mt-3">
          <p className="font-semibold text-foreground">{rank.puesto}</p>
          <p className="mt-1 text-foreground/80">{rank.hace}</p>
          <p className="mt-1">
            <Link href={sheetUrl.rank(rank.nombre)} className={`text-foreground/70 ${link}`}>
              Ver el rango y cómo ascender
            </Link>
          </p>
        </div>
      ) : null}

      {posts.length || areas.length ? (
        <div className="mt-4 border-t border-foreground/10 pt-4">
          <h3 className="font-semibold text-foreground">{isSelf ? "Tus cargos" : "Cargos"}</h3>
          <ul className="mt-1 space-y-1 text-foreground/80">
            {posts
              .filter((p) => !areas.some((a) => p.endsWith(a.area)))
              .map((p) => (
                <li key={p}>{p}</li>
              ))}
            {areas.map((a) => (
              <li key={a.area}>
                {a.puesto} de {a.area}. <span className="text-foreground/70">{a.hace}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {specialties.length ? (
        <div className="mt-4 border-t border-foreground/10 pt-4">
          <h3 className="font-semibold text-foreground">
            {specialties.length === 1 ? "Especialidad" : `${specialties.length} especialidades`}
          </h3>
          <ul className="mt-2 space-y-1">
            {specialties.map((s) => (
              <li key={s.curso}>
                <details>
                  <summary className="cursor-pointer rounded font-semibold text-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40">
                    {s.nombre}
                  </summary>
                  <p className="mb-2 mt-1 text-foreground/80">
                    {s.hace ?? `Habilita el curso ${s.curso}.`}{" "}
                    <Link href={sheetUrl.course(s.curso)} className={`text-foreground/70 ${link}`}>
                      Ver el curso
                    </Link>
                  </p>
                </details>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
