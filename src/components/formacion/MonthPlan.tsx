import Link from "next/link";
import { CourseLogo } from "@/components/company/CourseLogo";
import { courseTitle, sheetUrl } from "@/lib/company";
import type { PlannedCourse } from "@/lib/member-access";

/** Cursos que la planilla marca para este mes. */
export function MonthPlan({ courses }: { courses: PlannedCourse[] | null }) {
  return (
    <section aria-labelledby="este-mes-titulo" className="mt-6 rounded-2xl border border-foreground/10 bg-background/30 p-5 sm:p-6">
      <h2 id="este-mes-titulo" className="text-lg font-semibold text-foreground">
        Toca este mes
      </h2>
      <p className="mt-1 text-sm text-foreground/75">
        {!courses
          ? "El servidor no contestó. Probá de nuevo en un minuto."
          : courses.length
            ? "Cursos que la planilla marca para dictar este mes."
            : "La planilla no marca ningún curso para este mes."}
      </p>
      {courses?.length ? (
        <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
          {courses.map((c) => (
            <li key={c.codigo} className="flex items-center gap-4 border-t border-foreground/10 py-3 text-sm">
              <CourseLogo code={c.codigo} />
              <div className="min-w-0">
                <Link href={sheetUrl.course(c.codigo)} className="font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
                  {c.nombre.startsWith("(") ? c.codigo : courseTitle(c.nombre)}
                </Link>
                <p className="text-foreground/75">{c.instructor ? `Lo da ${c.instructor}` : "Sin instructor por ahora"}</p>
                {c.frecuencia ? <p className="text-foreground/75">Se dicta: {c.frecuencia.toLowerCase()}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
