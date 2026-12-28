import type { Metadata } from "next";
import Image from "next/image";
import { Block, NameLinks, Page, Unavailable } from "@/components/company/parts";
import { fetchCompany, key, slug, type CompanyRank } from "@/lib/company";
import { findRankImage } from "@/lib/rank-images";

export const metadata: Metadata = { title: "Rangos y deberes | Compañía Easy" };
export const revalidate = 60;
export const maxDuration = 60;

const DIVISIONS = [
  { id: "fenix", title: "Fénix, Drakon e Hydra", intro: "Grados del Ejército, del más bajo al más alto." },
  { id: "pegasus", title: "Pegasus", intro: "Grados de la Fuerza Aérea, del más bajo al más alto." },
];

export default async function RangosPage() {
  const company = await fetchCompany();
  if (!company?.sheets.grados?.length) return <Unavailable />;
  const { grados, ingresos, situaciones, reingreso } = company.sheets;
  const inUse = (r: CompanyRank) => key(r.uso) === "activo";

  const rows = (ranks: CompanyRank[]) => (
    <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
      {ranks.map((r) => {
        const holders = company.members.filter((m) => key(m.rango) === key(r.nombre));
        const image = findRankImage(r.nombre, r.division);
        const next = [
          r.requisito,
          r.asistencias ? `${r.asistencias} asistencias en el grado` : null,
          r.tiempo ? `${r.tiempo} como mínimo` : null,
          r.aprueba ? `lo aprueba: ${r.aprueba}` : null,
        ].filter(Boolean);
        return (
          <li
            key={r.nombre}
            id={slug(r.nombre)}
            className="grid scroll-mt-28 gap-x-8 gap-y-3 py-5 target:bg-leader/10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]"
          >
            <div className="flex gap-4">
              <div className="h-12 w-12 shrink-0">
                {image ? <Image src={image} alt="" width={48} height={48} className="h-12 w-12 object-contain" /> : null}
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">{r.nombre}</h3>
                <p className="text-sm text-foreground/70">{[r.abreviatura, r.codigo].filter(Boolean).join(" · ")}</p>
                {holders.length ? (
                  <p className="mt-1 text-sm text-foreground/80">
                    <NameLinks members={holders} />
                  </p>
                ) : null}
              </div>
            </div>
            <div className="text-sm leading-6">
              <p className="font-semibold text-foreground">{r.puesto}</p>
              <p className="mt-1 text-foreground/80">{r.hace}</p>
              {r.proximo ? (
                <p className="mt-2 text-foreground/70">
                  <span className="font-semibold text-foreground/90">Para ascender a {r.proximo.replace(/\s+\/\s+/g, " o ")}:</span>{" "}
                  {next.join("; ")}.
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );

  const table = (head: string[], body: (string | undefined)[][]) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[42rem] text-left text-sm leading-6">
        <thead>
          <tr className="border-b border-foreground/15">
            {head.map((h) => (
              <th key={h} scope="col" className="py-2 pr-6 font-medium text-foreground/70">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((r) => (
            <tr key={r[0]} className="border-b border-foreground/10 align-top text-foreground/80">
              {r.map((c, i) =>
                i ? (
                  <td key={i} className="py-3 pr-6">
                    {c ?? "Sin cambios"}
                  </td>
                ) : (
                  <th key={i} scope="row" className="py-3 pr-6 font-semibold text-foreground">
                    {c}
                  </th>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <Page title="Rangos y deberes" intro="Qué se espera de cada grado, qué hace en la Compañía y qué necesita para ascender.">
      {DIVISIONS.map((d) => {
        const all = grados.filter((r) => r.division === d.id).sort((a, b) => a.orden - b.orden);
        const reserved = all.filter((r) => !inUse(r));
        return (
          <Block key={d.id} id={d.id} title={d.title} intro={d.intro}>
            {rows(all.filter(inUse))}
            {reserved.length ? (
              <details className="mt-5">
                <summary className="cursor-pointer rounded text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40">
                  Ver los {reserved.length} grados que hoy no se usan
                </summary>
                <div className="mt-4">{rows(reserved)}</div>
              </details>
            ) : null}
          </Block>
        );
      })}

      {ingresos?.length ? (
        <Block title="Pasar a oficial u oficial técnico">
          {table(["Entra como", "Desde", "Requisitos", "Aprueba"], ingresos.map((x) => [x.carrera, x.desde, x.requisitos, x.aprueba]))}
        </Block>
      ) : null}
      {situaciones?.length ? (
        <Block id="situacion" title="Situación según la asistencia" intro="Se calcula sola con las misiones oficiales. Los entrenamientos y los cursos se registran aparte.">
          {table(["Situación", "Cuándo", "Qué implica", "Cómo se sale"], situaciones.map((x) => [x.situacion, x.cuando, x.implica, x.sale]))}
        </Block>
      ) : null}
      {reingreso?.length ? (
        <Block title="Volver después de una baja honrosa">
          {table(["Tiempo afuera", "Grado al volver", "Cursos a revalidar", "Puesto"], reingreso.map((x) => [x.tiempo, x.grado, x.cursos, x.puesto]))}
        </Block>
      ) : null}
    </Page>
  );
}
