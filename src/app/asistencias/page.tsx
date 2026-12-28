import { Section } from "@/components/ui/Section";

export const revalidate = 60;

type ServerSession = {
  id: number;
  fecha: string;
  tipo: string;
  mision: string;
  mapa: string;
  inicio: string;
  minutos: number;
  jugadores: { nombre: string; minutos: number; bajas: number | null; muertes: number | null }[];
};

const TIPO: Record<string, string> = {
  Mision: "Misión oficial",
  Entrenamiento: "Entrenamiento",
  "Fuera de dia": "Fuera de calendario",
};

async function getSessions(): Promise<ServerSession[] | null> {
  const base = (
    process.env.AUTH_BACKEND_URL ??
    (process.env.NODE_ENV !== "production" ? "http://localhost:3001" : "")
  ).replace(/\/+$/, "");
  if (!base) return null;
  try {
    const res = await fetch(`${base}/public/sessions`, {
      next: { revalidate },
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? ((await res.json()) as ServerSession[]) : null;
  } catch {
    return null;
  }
}

const fecha = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

export default async function AsistenciasPage() {
  const sessions = await getSessions();

  return (
    <Section
      title="Asistencias"
      subtitle="Misiones los miércoles y viernes, entrenamiento sábado o domingo. Las carga el servidor al terminar cada sesión."
    >
      {!sessions?.length ? (
        <p className="text-sm text-foreground/70">
          {sessions ? "Todavía no hay sesiones registradas." : "No pudimos traer las sesiones. Probá de nuevo en un rato."}
        </p>
      ) : (
        <ul className="space-y-4">
          {sessions.map((s) => (
            <li key={s.id} className="rounded-2xl border border-foreground/10 bg-background p-6">
              <h3 className="font-semibold text-foreground first-letter:uppercase">{fecha(s.fecha)}</h3>
              <p className="mt-1 text-sm text-foreground/70">
                {TIPO[s.tipo] ?? s.tipo} · {s.mision} ({s.mapa}) · {s.inicio} · {s.minutos} min · {s.jugadores.length} presentes
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-foreground/60">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Nombre</th>
                      <th className="py-2 pr-4 font-medium">Minutos</th>
                      <th className="py-2 pr-4 font-medium">Bajas</th>
                      <th className="py-2 font-medium">Muertes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.jugadores.map((p) => (
                      <tr key={p.nombre} className="border-t border-foreground/10">
                        <td className="py-2 pr-4">{p.nombre}</td>
                        <td className="py-2 pr-4 tabular-nums">{p.minutos}</td>
                        <td className="py-2 pr-4 tabular-nums">{p.bajas ?? "–"}</td>
                        <td className="py-2 tabular-nums">{p.muertes ?? "–"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
