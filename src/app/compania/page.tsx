import type { Metadata } from "next";
import { Block, MemberLink, NameLinks, Page, ReserveTag, Unavailable } from "@/components/company/parts";
import { courseTitle, fetchCompany, findMember, fireTeams, key, qualified, type Position } from "@/lib/company";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Organización | Compañía Easy" };
export const revalidate = 60;
export const maxDuration = 60;

export default async function OrganizacionPage() {
  const company = await fetchCompany();
  if (!company) return <Unavailable />;
  const { sheets } = company;

  const teams = fireTeams(company);
  const posts = (sheets.organigrama ?? []).filter((p) => !key(p.sub).startsWith("equipo") && key(p.unidad) !== "reserva");
  const units = [...new Set(posts.map((p) => p.unidad))].filter((u) => key(u) !== "plana mayor");
  const isNow = (when?: string) => key(when) === "hoy";

  // El mismo puesto se repite en cada escuadra: se explica una sola vez.
  const seen = new Set<string>();
  const positions = (sheets.puestos ?? []).filter((p) => {
    const id = key(`${p.puesto} ${p.curso}`);
    return p.puesto && !seen.has(id) && Boolean(seen.add(id));
  });
  const current = positions.filter((p) => p.fase === "1");
  const later = positions.filter((p) => p.fase !== "1");
  const courseName = (code: string) => {
    const c = sheets.cursos?.find((x) => key(x.codigo) === key(code));
    return c ? `${courseTitle(c.nombre)} (${c.codigo})` : code;
  };

  const list = (items: Position[]) => (
    <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
      {items.map((p) => {
        const able = p.curso ? qualified(company, p.curso) : [];
        return (
          <li key={`${p.puesto}-${p.curso}`} className="grid gap-x-8 gap-y-2 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <div>
              <h3 className="text-base font-semibold text-foreground">{p.puesto}</h3>
              <p className="mt-0.5 text-sm text-foreground/70">{p.grado}</p>
            </div>
            <div className="text-sm leading-6 text-foreground/80">
              <p>{p.hace}</p>
              {p.curso ? (
                <p className="mt-1.5 text-foreground/70">
                  Pide {courseName(p.curso)}. {able.length ? <>Pueden cubrirlo: <NameLinks members={able} />.</> : "Todavía no hay nadie habilitado."}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );

  return (
    <Page
      title="Organización de la Compañía"
      intro="Quién manda, quién está en cada equipo de fuego y qué hace cada puesto en misión."
    >
      {teams.length ? (
        <Block title="Equipos de fuego" intro="El líder va primero. Cuando se arma otro equipo, aparece acá solo.">
          <div className="grid gap-5 md:grid-cols-2">
            {teams.map((t, i) => (
              <section key={t.name} className="rounded-2xl border border-foreground/15 bg-foreground/[0.03] p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-2">
                  <h3 className="text-lg font-semibold text-foreground">{t.name}</h3>
                  <p className="text-sm text-foreground/70">Equipo de fuego {i + 1}</p>
                </div>
                {t.callsign ? <p className="px-2 text-sm text-leader">En la radio: {t.callsign}</p> : null}
                <ul className="mt-3 space-y-1">
                  {t.members.map((m) => (
                    <li key={m.id}>
                      <MemberLink member={m} detail={m.puesto && key(m.puesto) !== "integrante" ? m.puesto : null} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Block>
      ) : null}

      {units.length ? (
        <Block title="Cadena de mando">
          <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
            {units.map((unit) => (
              <section key={unit}>
                <h3 className="text-base font-semibold text-foreground">{unit}</h3>
                <dl className="mt-2 divide-y divide-foreground/10 border-y border-foreground/10">
                  {posts
                    .filter((p) => p.unidad === unit)
                    .map((p, i) => {
                      const member = findMember(company, p.nombre);
                      return (
                        <div key={i} className="flex items-center justify-between gap-4 py-3 text-sm">
                          <dt className="text-foreground/70">
                            {p.puesto}
                            {p.sub ? `, ${p.sub}` : ""}
                            {p.indicativo ? <span className="block text-xs text-foreground/60">{p.indicativo}</span> : null}
                          </dt>
                          <dd className="flex items-center gap-2 text-right font-semibold text-foreground">
                            {member ? <NameLinks members={[member]} /> : <span className="font-normal text-foreground/60">Vacante</span>}
                            {member?.reserva ? <ReserveTag /> : null}
                          </dd>
                        </div>
                      );
                    })}
                </dl>
              </section>
            ))}
          </div>
        </Block>
      ) : null}

      {sheets.areas?.length ? (
        <Block title="Áreas de administración">
          <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
            {sheets.areas.map((a) => {
              const member = findMember(company, a.nombre);
              return (
                <li key={a.area} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
                  <div>
                    <h3 className="text-base font-semibold text-foreground">{a.area}</h3>
                    <p className="text-sm text-foreground/70">
                      {a.puesto}: {member ? <NameLinks members={[member]} /> : "vacante"}
                    </p>
                  </div>
                  <p className="text-sm leading-6 text-foreground/80">{a.hace}</p>
                </li>
              );
            })}
          </ul>
        </Block>
      ) : null}

      {sheets.fases?.length ? (
        <Block
          title="Cuánta gente somos y quién manda"
          intro="La estructura crece con los que vienen a cada misión, y el grado de quien manda crece con ella."
        >
          <ol className="grid gap-4 md:grid-cols-2">
            {sheets.fases.map((f) => (
              <li
                key={f.nombre}
                className={cn("rounded-2xl border p-5", isNow(f.cuando) ? "border-leader/60 bg-leader/10" : "border-foreground/15")}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className="text-base font-semibold text-foreground">{f.nombre}</h3>
                  <p className={cn("text-sm", isNow(f.cuando) ? "font-semibold text-leader" : "text-foreground/70")}>
                    {isNow(f.cuando) ? "Estamos acá" : f.cuando}
                  </p>
                </div>
                <p className="mt-2 text-sm leading-6 text-foreground/80">{f.arma}</p>
                <p className="mt-2 text-sm text-foreground/70">
                  {/^\d/.test(f.gente ?? "") ? `${f.gente} por misión` : "Según la misión"}
                  {f.manda ? `. Manda: ${f.manda}` : ""}
                </p>
              </li>
            ))}
          </ol>
        </Block>
      ) : null}

      {current.length ? (
        <Block id="puestos" title="Qué hace cada puesto en misión" intro="Los puestos que usamos hoy. Se asignan en cada misión entre quienes tienen el curso.">
          {list(current)}
          {later.length ? (
            <details className="mt-6">
              <summary className="cursor-pointer rounded text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40">
                Ver los {later.length} puestos que se suman cuando seamos más
              </summary>
              <div className="mt-4">{list(later)}</div>
            </details>
          ) : null}
        </Block>
      ) : null}
    </Page>
  );
}
