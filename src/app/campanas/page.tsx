import { Fragment } from "react";
import Link from "next/link";
import { MembersOnly } from "@/components/auth/MembersOnly";
import { Medal } from "@/components/campaigns/Medal";
import { ServerLiveCard } from "@/components/campaigns/ServerLiveCard";
import { NextEventCard } from "@/components/calendar/NextEventCard";
import { Section } from "@/components/ui/Section";
import { campaignDates, campaignState, mapName, type Campaign, type CampaignState } from "@/lib/campaigns";
import { fetchCampaigns, memberAccess } from "@/lib/member-access";
import { fetchPublic } from "@/lib/public-backend";

export const metadata = { title: "Campañas | Compañía Easy" };
export const maxDuration = 60;

const facts = (c: Campaign) =>
  [
    c.map && mapName(c.map),
    campaignDates(c),
    c.misiones ? `${c.misiones} ${c.misiones === 1 ? "misión jugada" : "misiones jugadas"}` : null,
    c.minutos ? `${Math.round(c.minutos / 60)} h en el terreno` : null,
  ]
    .filter(Boolean)
    .join(" · ");

export default async function CampanasPage() {
  const access = await memberAccess();
  if (access !== "member") return <MembersOnly title="Campañas" access={access} />;

  const [overview, members] = await Promise.all([
    fetchCampaigns(),
    fetchPublic<{ id: number; name: string }[]>("/public/members", 60).catch(() => null),
  ]);
  const names = new Map((members ?? []).map((m) => [m.id, m.name]));
  const by = (state: CampaignState) => overview?.campanas.filter((c) => campaignState(c) === state) ?? [];
  const open: [string, Campaign[]][] = [
    ["En curso", by("curso")],
    ["Suspendidas", by("suspendida")],
  ];
  const finished = by("terminada");

  return (
    <Section title="Campañas" subtitle="Lo que se está jugando, lo que quedó en pausa y las medallas de cada campaña terminada.">
      {overview ? null : (
        <p role="alert" className="mb-6 text-base text-foreground/85">
          El servidor no contestó. Probá de nuevo en un minuto.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <ServerLiveCard overview={overview} />
        <NextEventCard />
      </div>

      {open.map(([title, list]) =>
        list.length ? (
          <Fragment key={title}>
            <h3 className="mt-12 text-xl font-semibold tracking-tight text-foreground">{title}</h3>
            <ul className="mt-4 divide-y divide-foreground/10 border-y border-foreground/10">
              {list.map((c) => (
                <li key={c.id} className="flex items-start gap-5 py-6">
                  <Medal emblem={c.emblem} earned={false} className="h-20 w-16 shrink-0" />
                  <div className="max-w-2xl">
                    <h4 className="text-lg font-semibold text-foreground">Campaña {c.name}</h4>
                    <p className="mt-0.5 text-sm text-foreground/75">{facts(c)}</p>
                    {c.description ? <p className="mt-2 text-base leading-7 text-foreground/85">{c.description}</p> : null}
                    {c.suspended ? <p className="mt-2 text-sm text-foreground/85">En pausa por ahora. La medalla se entrega cuando se termine.</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </Fragment>
        ) : null,
      )}

      {finished.length ? (
        <>
          <h3 className="mt-12 text-xl font-semibold tracking-tight text-foreground">Terminadas</h3>
          <ul className="mt-4 divide-y divide-foreground/10 border-y border-foreground/10">
            {finished.map((c) => {
              const holders = c.medallas.flatMap((id) => (names.has(id) ? [{ id, name: names.get(id)! }] : []));
              return (
                <li key={c.id} className="flex items-start gap-5 py-6">
                  <Medal emblem={c.emblem} className="h-24 w-[4.700rem] shrink-0" />
                  <div className="max-w-2xl">
                    <h4 className="text-lg font-semibold text-foreground">Campaña {c.name}</h4>
                    <p className="mt-0.5 text-sm text-foreground/75">{facts(c)}</p>
                    {c.description ? <p className="mt-2 text-base leading-7 text-foreground/85">{c.description}</p> : null}
                    {holders.length ? (
                      <p className="mt-3 text-sm leading-6 text-foreground/85">
                        <span className="font-semibold text-foreground">Con la medalla: </span>
                        {holders.map((h, i) => (
                          <span key={h.id}>
                            {i ? ", " : ""}
                            <Link href={`/usuario/${h.id}`} prefetch={false} className="underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
                              {h.name}
                            </Link>
                          </span>
                        ))}
                      </p>
                    ) : (
                      <p className="mt-3 text-sm text-foreground/75">Falta cargar quiénes la ganaron.</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </Section>
  );
}
