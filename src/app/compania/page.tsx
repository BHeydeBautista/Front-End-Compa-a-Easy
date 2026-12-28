import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { MemberLink, NameLinks, Page, Unavailable } from "@/components/company/parts";
import { courseTitle, fetchCompany, findMember, fireTeams, key, qualified, type CompanyMember, type FireTeam, type Position } from "@/lib/company";
import { DEPUTY, teamSlots } from "@/lib/team-advice";

export const metadata: Metadata = { title: "Organización | Compañía Easy" };
export const revalidate = 60;
export const maxDuration = 60;

const summary =
  "flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded text-lg font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40";

/** La línea que une un escalón con el de abajo. */
function Joint({ to }: { to: number }) {
  const edge = `${50 / to}%`;
  return (
    <div aria-hidden="true" className="relative h-10">
      <div className="absolute left-1/2 h-full w-px bg-foreground/30 md:h-1/2" />
      <div className="absolute top-1/2 hidden h-1/2 border-x border-t border-foreground/30 md:block" style={{ left: edge, right: edge }} />
    </div>
  );
}

function Vacant({ post }: { post: string }) {
  return (
    <p className="flex min-h-14 items-center gap-3 px-2 py-1.5">
      <span aria-hidden="true" className="h-9 w-9 shrink-0 rounded-full border border-dashed border-foreground/35" />
      <span>
        <span className="block text-base font-semibold text-foreground/85">Vacante</span>
        <span className="block text-sm text-foreground/75">{post}</span>
      </span>
    </p>
  );
}

export default async function OrganizacionPage() {
  const company = await fetchCompany();
  if (!company) return <Unavailable />;
  const { sheets, members } = company;

  const teams = fireTeams(company);
  const chart = (sheets.organigrama ?? []).filter((p) => !key(p.sub).startsWith("equipo"));
  const inUnit = (...units: string[]) => chart.filter((p) => units.includes(key(p.unidad)));

  // Una persona con varios cargos sale una sola vez, con todos juntos.
  const command: { member: CompanyMember; posts: string[] }[] = [];
  for (const p of inUnit("mando", "fenix")) {
    const member = findMember(company, p.nombre);
    if (!member || !p.puesto) continue;
    const known = command.find((c) => c.member.id === member.id);
    if (known) known.posts.push(p.puesto.toLowerCase());
    else command.push({ member, posts: [p.puesto] });
  }
  const support = [...new Set(chart.map((p) => p.unidad))].filter((u) => !["mando", "fenix", "plana mayor", "reserva"].includes(key(u)));
  const placed = new Set([
    ...command.map((c) => c.member.id),
    ...teams.flatMap((t) => t.members.map((m) => m.id)),
    ...support.flatMap((u) => inUnit(key(u)).flatMap((p) => findMember(company, p.nombre)?.id ?? [])),
  ]);
  const reserve = members.filter((m) => m.reserva && !placed.has(m.id));
  const loose = members.filter((m) => !m.reserva && !placed.has(m.id));

  const vacancies = (t: FireTeam) => {
    const has = (post: string) => t.members.some((m) => key(m.puesto) === key(post));
    const slots = teamSlots(sheets, t.name).filter((s) => s.post !== DEPUTY);
    // Mientras nadie tenga un puesto de línea asignado, no se muestran huecos.
    return slots.slice(1).some((s) => has(s.post)) ? slots.filter((s) => !has(s.post)) : [];
  };

  // El mismo puesto se repite en cada escuadra: se explica una sola vez.
  const seen = new Set<string>();
  const positions = (sheets.puestos ?? []).filter((p) => {
    const id = key(`${p.puesto} ${p.curso}`);
    return p.fase === "1" && p.puesto && !seen.has(id) && Boolean(seen.add(id));
  });
  const courseName = (code: string) => {
    const c = sheets.cursos?.find((x) => key(x.codigo) === key(code));
    return c ? `${courseTitle(c.nombre)} (${c.codigo})` : code;
  };
  const position = (p: Position) => {
    const able = p.curso ? qualified(company, p.curso) : [];
    return (
      <li key={`${p.puesto}-${p.curso}`} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div>
          <h3 className="text-base font-semibold text-foreground">{p.puesto}</h3>
          <p className="text-sm text-foreground/75">{p.grado}</p>
        </div>
        <div className="text-sm leading-6 text-foreground/85">
          <p>{p.hace}</p>
          {p.curso ? (
            <p className="mt-1">
              Pide {courseName(p.curso)}. {able.length ? <>Pueden cubrirlo: <NameLinks members={able} />.</> : "Todavía no hay nadie habilitado."}
            </p>
          ) : null}
        </div>
      </li>
    );
  };

  return (
    <Page title="Organización" intro="Quién manda y quién está en cada equipo.">
      <div>
        {command.length ? (
          <section aria-labelledby="mando-titulo" className="mx-auto max-w-3xl rounded-2xl border border-leader/60 bg-leader/[0.07] p-4">
            <h2 id="mando-titulo" className="px-2 text-lg font-semibold text-foreground">
              Mando
            </h2>
            <ul className="mt-1 grid gap-1 sm:grid-cols-2">
              {command.map((c) => (
                <li key={c.member.id}>
                  <MemberLink member={c.member} detail={c.posts.join(", ")} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {teams.length ? (
          <>
            <Joint to={Math.min(teams.length, 2)} />
            <div className="grid items-start gap-5 md:grid-cols-2">
              {teams.map((t, i) => (
                <section key={t.name} aria-label={t.name} className="rounded-2xl border border-foreground/20 bg-foreground/[0.04] p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-2">
                    <h2 className="text-lg font-semibold text-foreground">{t.name}</h2>
                    <p className="text-sm text-foreground/75">Equipo de fuego {i + 1}</p>
                  </div>
                  {t.callsign ? <p className="px-2 text-sm font-medium text-leader">En la radio: {t.callsign}</p> : null}
                  <ul className="mt-2 space-y-1">
                    {t.members.map((m, n) => (
                      <li key={m.id} className={n ? undefined : "rounded-xl bg-foreground/[0.06]"}>
                        <MemberLink member={m} detail={m.puesto && key(m.puesto) !== "integrante" ? m.puesto : null} />
                      </li>
                    ))}
                    {vacancies(t).map((s) => (
                      <li key={s.id}>
                        <Vacant post={s.post} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </>
        ) : null}

        {support.length ? (
          <>
            <Joint to={Math.min(support.length, 3)} />
            <div className="grid items-start gap-5 md:grid-cols-3">
              {support.map((unit) => {
                const byPerson = new Map<number, { member: CompanyMember; posts: string[] }>();
                const empty: string[] = [];
                for (const p of inUnit(key(unit))) {
                  const member = findMember(company, p.nombre);
                  if (!member) empty.push(p.puesto ?? "Sin puesto");
                  else if (byPerson.has(member.id)) byPerson.get(member.id)!.posts.push(p.puesto ?? "");
                  else byPerson.set(member.id, { member, posts: [p.puesto ?? ""] });
                }
                return (
                  <section key={unit} aria-label={unit} className="rounded-2xl border border-foreground/15 p-4">
                    <h2 className="px-2 text-lg font-semibold text-foreground">{unit}</h2>
                    <ul className="mt-1">
                      {[...byPerson.values()].map(({ member, posts }) => (
                        <li key={member.id}>
                          <MemberLink member={member} detail={posts.filter(Boolean).join(", ")} />
                        </li>
                      ))}
                      {empty.map((post) => (
                        <li key={post}>
                          <Vacant post={post} />
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          </>
        ) : null}
      </div>

      {loose.length || reserve.length ? (
        <div className="space-y-2 text-base leading-7 text-foreground/85">
          {loose.length ? (
            <p>
              <span className="font-semibold text-foreground">Sin equipo todavía: </span>
              <NameLinks members={loose} />
            </p>
          ) : null}
          {reserve.length ? (
            <p>
              <span className="font-semibold text-foreground">En reserva: </span>
              <NameLinks members={reserve} />
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="divide-y divide-foreground/15 border-y border-foreground/15">
        {positions.length ? (
          <details id="puestos" className="scroll-mt-28 group py-1">
            <summary className={summary}>
              Qué hace cada puesto en misión
              <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
            </summary>
            <ul className="divide-y divide-foreground/10 pb-4">{positions.map(position)}</ul>
          </details>
        ) : null}
        {sheets.areas?.length ? (
          <details className="group py-1">
            <summary className={summary}>
              Quién lleva cada área
              <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
            </summary>
            <ul className="divide-y divide-foreground/10 pb-4">
              {sheets.areas.map((a) => {
                const member = findMember(company, a.nombre);
                return (
                  <li key={a.area} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
                    <div>
                      <h3 className="text-base font-semibold text-foreground">{a.area}</h3>
                      <p className="text-sm text-foreground/85">{member ? <NameLinks members={[member]} /> : "Vacante"}</p>
                    </div>
                    <p className="text-sm leading-6 text-foreground/85">{a.hace}</p>
                  </li>
                );
              })}
            </ul>
          </details>
        ) : null}
      </div>
    </Page>
  );
}
