import type { CompanyRank, CompanySheets, Position } from "@/lib/company";
import { key } from "@/lib/text-key";

// Recomienda a quién poner en cada puesto de los equipos de fuego, con lo que
// pide la planilla: curso, grado, situación y asistencia. Solo aconseja.
export type Candidate = {
  id: number;
  name: string;
  rank: string | null;
  order: number;
  division: string | null;
  situation: string;
  missions: number;
  courses: string[];
  team: string | null;
  post: string | null;
  /** Ya manda la compañía, el pelotón o la escuadra. */
  command: string | null;
};
export type Slot = { id: string; team: string; post: string; grade: string | null; course: string | null };
export type Advice = { candidate: Candidate; score: number; good: string[]; bad: string[] };

export const LEADER = "Líder de equipo";
export const DEPUTY = "Líder de equipo suplente";
export const MEMBER = "Integrante";

// Cursos que alcanzan para cubrir otro del mismo tema.
const COVERS: Record<string, string[]> = { "C.P.I": ["C.M.C"], "C.L": ["C.L.E", "C.L.E.II", "C.L.C"] };

export const isActive = (c: Candidate) => !c.situation || key(c.situation) === "activo";
export const slotId = (team: string, post: string) => `${key(team)}|${key(post)}`;

/** Los puestos de un equipo según la hoja "Estructura operativa", más el líder suplente. */
export function teamSlots(sheets: CompanySheets, team: string): Slot[] {
  const now = (sheets.puestos ?? []).filter((p) => p.fase === "1" && p.puesto && key(p.unidad).includes("equipo"));
  const own = now.filter((p) => key(p.unidad).endsWith(key(team)));
  const model = own.length ? own : now.filter((p) => p.unidad === now[0]?.unidad);
  const slot = (p: Position, post = p.puesto!): Slot => ({ id: slotId(team, post), team, post, grade: p.grado ?? null, course: p.curso ?? null });
  const leader = model.find((p) => key(p.puesto) === key(LEADER));
  return [
    ...(leader ? [slot(leader), slot(leader, DEPUTY)] : []),
    ...model.filter((p) => p !== leader).map((p) => slot(p)),
  ];
}

export const structureTeams = (sheets: CompanySheets) => [
  ...new Set(
    (sheets.puestos ?? [])
      .filter((p) => p.fase === "1")
      .flatMap((p) => p.unidad?.match(/Equipo [^·]+$/i)?.[0].trim() ?? []),
  ),
];

const isLeading = (slot: Slot) => key(slot.post).startsWith("lider");

export function advise(c: Candidate, slot: Slot, ranks: CompanyRank[]): Advice {
  const good: string[] = [];
  const bad: string[] = [];
  let score = 0;
  const has = (code: string) => c.courses.some((x) => key(x) === key(code));

  if (slot.course) {
    const cover = COVERS[slot.course]?.find(has);
    if (has(slot.course)) {
      score += 100;
      good.push(`tiene el ${slot.course}`);
    } else if (cover) {
      score += 75;
      good.push(`lo cubre con el ${cover}`);
      bad.push(`le falta el ${slot.course}`);
    } else bad.push(`le falta el ${slot.course}`);
  }

  // "Sargento / Cabo" pide el menor de los dos; "Sargento o superior", Sargento.
  const wanted = (slot.grade ?? "").split(/\/| o superior/).flatMap((g) => {
    const rank = ranks.find((r) => r.division === "fenix" && key(r.nombre) === key(g));
    return rank ? [rank.orden] : [];
  });
  const min = wanted.length ? Math.min(...wanted) : 0;
  if (c.order >= min) {
    score += 40;
    if (c.rank) good.push(`es ${c.rank}`);
  } else {
    score -= 10 + (min - c.order);
    bad.push(`el puesto pide ${slot.grade}`);
  }
  // Los sargentos rinden más mandando; los puestos de línea son para los demás.
  if (isLeading(slot)) score += Math.min(c.order, 60) / 2;
  else if (c.order >= 50) score -= 25;

  score += Math.min(c.missions, 60) / 3;
  good.push(`${c.missions} ${c.missions === 1 ? "misión" : "misiones"}`);
  // Ante un empate, que nadie cambie de equipo porque sí.
  if (key(c.team) === key(slot.team)) score += 8;

  if (!isActive(c)) {
    score -= 200;
    bad.push(`está en ${c.situation === "Auxiliar (Reserva)" ? "reserva" : c.situation.toLowerCase()}`);
  }
  if (c.command) {
    score -= 200;
    bad.push(`ya es ${c.command}`);
  }
  if (c.division && c.division !== "fenix") {
    score -= 200;
    bad.push("es de Pegasus");
  }
  return { candidate: c, score, good, bad };
}

export const ranked = (people: Candidate[], slot: Slot, ranks: CompanyRank[]) =>
  people.map((c) => advise(c, slot, ranks)).sort((a, b) => b.score - a.score || a.candidate.name.localeCompare(b.candidate.name, "es"));

/** El mejor reparto entre todos los puestos a la vez. `fixed`: puesto -> persona que no se toca. */
export function bestTeams(people: Candidate[], slots: Slot[], ranks: CompanyRank[], fixed: Record<string, number>): Record<string, number> {
  const taken = new Set(Object.values(fixed));
  const open = slots.filter((s) => !(s.id in fixed));
  const value = (c: Candidate, s: Slot) => advise(c, s, ranks).score * (s.post === DEPUTY ? 0.4 : 1);
  const pool = people
    .filter((c) => !taken.has(c.id))
    .map((c) => ({ c, best: Math.max(0, ...open.map((s) => value(c, s))) }))
    .filter((p) => p.best > 0)
    .sort((a, b) => b.best - a.best)
    .slice(0, 16)
    .map((p) => p.c);

  // Por cada conjunto de gente ya ubicada, el mejor puntaje hasta ese puesto.
  let states = new Map<number, { score: number; picks: Record<string, number> }>([[0, { score: 0, picks: {} }]]);
  for (const s of open) {
    const next = new Map(states);
    const values = pool.map((c) => value(c, s));
    for (const [mask, state] of states) {
      pool.forEach((c, i) => {
        if (mask & (1 << i) || values[i] <= 0) return;
        const to = mask | (1 << i);
        const score = state.score + values[i];
        if (score > (next.get(to)?.score ?? -1)) next.set(to, { score, picks: { ...state.picks, [s.id]: c.id } });
      });
    }
    states = next;
  }
  const best = [...states.values()].reduce((a, b) => (b.score > a.score ? b : a));
  return { ...fixed, ...best.picks };
}
