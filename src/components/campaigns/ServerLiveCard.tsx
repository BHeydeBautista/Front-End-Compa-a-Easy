import Link from "next/link";
import { campaignOf, mapName, type CampaignsOverview } from "@/lib/campaigns";

/** Qué está corriendo ahora en el servidor de Arma. */
export function ServerLiveCard({ overview, linkToCampaigns = false }: { overview: CampaignsOverview | null; linkToCampaigns?: boolean }) {
  const live = overview?.servidor ?? null;
  const loaded = live?.online ? live.mission : null;
  const campaign = overview ? campaignOf(overview.campanas, loaded) : undefined;
  const map = live?.map ? mapName(live.map) : null;

  return (
    <section aria-labelledby="servidor-titulo" className="flex flex-col rounded-2xl border border-foreground/10 bg-background/70 p-5 backdrop-blur">
      <h2 id="servidor-titulo" className="flex items-center gap-2 text-sm font-semibold text-foreground/80">
        <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${loaded ? "bg-emerald-500" : "bg-foreground/30"}`} />
        {loaded ? "En el servidor ahora" : live ? "Servidor apagado" : "Sin señal del servidor"}
      </h2>
      {loaded ? (
        <>
          <p className="mt-2 text-xl font-semibold tracking-tight text-foreground">
            {campaign ? `Campaña ${campaign.name}` : loaded}
          </p>
          <p className="mt-1 text-sm text-foreground/80">
            {[map, `${live!.players} de ${live!.slots} jugando`].filter(Boolean).join(" · ")}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-foreground/80">Cuando haya una misión cargada, la vas a ver acá.</p>
      )}
      {linkToCampaigns ? (
        <Link href="/campanas" className="mt-auto pt-3 text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
          Ver campañas
        </Link>
      ) : null}
    </section>
  );
}
