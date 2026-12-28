import { WEEKLY_MISSIONS } from "@/lib/schedule";

export function CompanyStats({ integrantes, cursos, misiones }: { integrantes: number; cursos: number; misiones: number }) {
  const items = [
    [String(integrantes), "integrantes"],
    [`+${misiones}`, "misiones jugadas"],
    [String(cursos), "cursos para hacer"],
    [String(WEEKLY_MISSIONS), "misiones por semana"],
  ];
  return (
    <section aria-label="La Compañía en números" className="border-b border-foreground/10 bg-foreground/[0.03]">
      <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-8 px-4 py-10 sm:grid-cols-4 sm:px-6">
        {items.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="mt-1 text-sm text-foreground/70">{label}</dt>
            <dd className="text-4xl font-bold tabular-nums tracking-tight text-foreground sm:text-5xl">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
