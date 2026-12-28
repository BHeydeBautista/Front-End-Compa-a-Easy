import { campaignDates, type Campaign } from "@/lib/campaigns";
import { Medal } from "./Medal";

/** Distinciones de una persona: una por cada campaña que terminó. */
export function MedalList({ campaigns, userId, isSelf }: { campaigns: Campaign[]; userId: number; isSelf: boolean }) {
  const earned = campaigns.filter((c) => c.medallas.includes(userId));
  const next = campaigns.find((c) => !c.endsOn);
  if (!earned.length && !next) return null;

  return (
    <section aria-labelledby="distinciones-titulo" className="rounded-2xl border border-foreground/10 bg-background/70 p-5 backdrop-blur sm:p-6">
      <h2 id="distinciones-titulo" className="text-lg font-semibold text-foreground">
        Distinciones
      </h2>
      {earned.length ? (
        <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-5">
          {earned.map((c) => (
            <li key={c.id} className="flex items-center gap-4">
              <Medal emblem={c.emblem} className="h-20 w-16 shrink-0" />
              <div>
                <p className="text-base font-semibold text-foreground">Campaña {c.name}</p>
                <p className="text-sm text-foreground/70">{campaignDates(c) ?? c.map}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-foreground/70">
          {isSelf ? "Todavía no tenés medallas." : "Todavía no tiene medallas."} Se ganan al terminar una campaña.
        </p>
      )}
      {isSelf && next ? (
        <div className="mt-5 flex items-center gap-4 border-t border-foreground/10 pt-5">
          <Medal emblem={next.emblem} earned={false} className="h-14 w-11 shrink-0" />
          <p className="text-sm text-foreground/80">
            Próxima: <span className="font-semibold text-foreground">Campaña {next.name}</span>. Se entrega cuando termine.
          </p>
        </div>
      ) : null}
    </section>
  );
}
