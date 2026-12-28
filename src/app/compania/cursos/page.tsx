import type { Metadata } from "next";
import { CourseLogo } from "@/components/company/CourseLogo";
import { Block, NameLinks, Page, Unavailable } from "@/components/company/parts";
import { courseTitle, fetchCompany, key, qualified, slug, type CompanyCourse } from "@/lib/company";

export const metadata: Metadata = { title: "Cursos y especialidades | Compañía Easy" };
export const revalidate = 60;
export const maxDuration = 60;

export default async function CursosPage() {
  const company = await fetchCompany();
  if (!company?.sheets.cursos?.length) return <Unavailable />;
  const { cursos, especialidades = [], puestos = [] } = company.sheets;
  const role = (code: string) => especialidades.find((s) => key(s.curso) === key(code));

  const rows = (items: CompanyCourse[]) => (
    <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
      {items.map((c) => {
        const able = qualified(company, c.codigo);
        const specialty = role(c.codigo);
        const duty = specialty ? puestos.find((p) => key(p.curso) === key(c.codigo) && p.hace)?.hace : null;
        const facts = [
          c.rangoMinimo ? `Desde ${c.rangoMinimo}` : null,
          c.requeridos ? `pide antes: ${key(c.requeridos) === "todos" ? "todos los anteriores" : c.requeridos.replace(/\s*-\s*/g, ", ")}` : null,
          c.instructor ? `lo da ${c.instructor}` : "sin instructor por ahora",
          c.frecuencia ? `se dicta: ${c.frecuencia.toLowerCase()}` : null,
        ].filter(Boolean);
        return (
          <li key={c.codigo} id={slug(c.codigo)} className="flex scroll-mt-28 gap-4 py-5 target:bg-leader/10">
            <CourseLogo code={c.codigo} />
            <div className="min-w-0 flex-1 text-sm leading-6">
              <h3 className="text-base font-semibold text-foreground">
                {c.nombre.startsWith("(") ? c.codigo : courseTitle(c.nombre)}{" "}
                <span className="font-normal text-foreground/60">{c.nombre.startsWith("(") ? "" : c.codigo}</span>
              </h3>
              {specialty ? (
                <p className="text-foreground/80">
                  <span className="font-semibold text-leader">Especialidad: {specialty.nombre}.</span> {duty}
                </p>
              ) : null}
              <p className="text-foreground/70">{facts.join(" · ")}</p>
              <p className="text-foreground/70">
                {able.length ? <>Lo tienen: <NameLinks members={able} /></> : "Todavía no lo tiene nadie en actividad"}
              </p>
            </div>
            {c.esteMes ? (
              <p className="hidden h-fit shrink-0 rounded-full border border-leader/50 px-3 py-1 text-xs font-semibold text-leader sm:block">
                Toca este mes
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );

  const short = especialidades.filter((s) => qualified(company, s.curso).length < 2);

  return (
    <Page title="Cursos y especialidades" intro="Para qué sirve cada curso, desde qué rango se puede hacer y quién ya lo tiene.">
      {short.length ? (
        <p className="rounded-2xl border border-leader/40 bg-leader/10 p-5 text-sm leading-6 text-foreground/90">
          <span className="font-semibold">Hace falta gente para:</span>{" "}
          {short.map((s, i) => (
            <span key={s.curso}>
              {i ? ", " : ""}
              <a href={`#${slug(s.curso)}`} className="underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
                {s.nombre}
              </a>
            </span>
          ))}
          . Hay menos de dos personas en actividad con el curso.
        </p>
      ) : null}
      <Block title="Cursos de ascenso" intro="Los que piden los rangos para subir.">
        {rows(cursos.filter((c) => c.tipo === "ascenso"))}
      </Block>
      <Block title="Cursos de especialidad" intro="Los que te habilitan para un rol en misión.">
        {rows(cursos.filter((c) => c.tipo !== "ascenso"))}
      </Block>
    </Page>
  );
}
