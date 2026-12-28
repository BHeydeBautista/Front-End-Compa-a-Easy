import type { Metadata } from "next";
import { GearPicker } from "@/components/company/GearPicker";
import { Block, Page, Unavailable } from "@/components/company/parts";
import { fetchCompany } from "@/lib/company";

export const metadata: Metadata = { title: "Equipamiento y radio | Compañía Easy" };
export const revalidate = 60;
export const maxDuration = 60;

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

export default async function EquipamientoPage() {
  const company = await fetchCompany();
  if (!company) return <Unavailable />;
  const { equipamiento = [], equipamientoEspecialidad = [], indicativos = [], frecuencias = [] } = company.sheets;
  const groups = [...new Set(indicativos.map((i) => i.grupo))];

  return (
    <Page title="Equipamiento y radio" intro="Qué llevar a la misión según tu rango y tu especialidad, y cómo se llama a cada uno por radio.">
      {equipamiento.length ? (
        <Block title="Equipamiento" intro="Elegí tu rango y tu especialidad para ver la lista completa.">
          <GearPicker rows={equipamiento} extras={equipamientoEspecialidad} />
        </Block>
      ) : null}
      {groups.length ? (
        <Block title="Indicativos de radio">
          <div className="grid gap-x-10 gap-y-8 md:grid-cols-3">
            {groups.map((g) => (
              <section key={g}>
                <h3 className="text-base font-semibold text-foreground">{sentence(g)}</h3>
                <dl className="mt-2 divide-y divide-foreground/10 border-y border-foreground/10">
                  {indicativos
                    .filter((i) => i.grupo === g)
                    .map((i) => (
                      <div key={i.rol} className="flex justify-between gap-4 py-2.5 text-sm">
                        <dt className="text-foreground/70">{i.rol}</dt>
                        <dd className="text-right font-semibold text-foreground">{i.indicativo}</dd>
                      </div>
                    ))}
                </dl>
              </section>
            ))}
          </div>
        </Block>
      ) : null}
      {frecuencias.length ? (
        <Block title="Frecuencias">
          <dl className="max-w-md divide-y divide-foreground/10 border-y border-foreground/10">
            {frecuencias.map((f) => (
              <div key={f.unidad} className="flex justify-between gap-4 py-2.5 text-sm">
                <dt className="text-foreground/70">{f.unidad}</dt>
                <dd className="font-semibold tabular-nums text-foreground">{[f.principal, f.equipos].filter(Boolean).join(" · equipos ")}</dd>
              </div>
            ))}
          </dl>
        </Block>
      ) : null}
    </Page>
  );
}
