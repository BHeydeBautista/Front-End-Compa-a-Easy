import { fetchPublic } from "@/lib/public-backend";

// Hojas de consulta de la planilla (las manda la notebook cada 30 minutos).
export type CompanyRank = {
  nombre: string;
  division: string;
  orden: number;
  codigo?: string | null;
  abreviatura?: string | null;
  carrera?: string | null;
  puesto?: string | null;
  hace?: string | null;
  proximo?: string | null;
  requisito?: string | null;
  asistencias?: number | null;
  tiempo?: string | null;
  aprueba?: string | null;
  uso?: string | null;
};
export type CompanyCourse = {
  codigo: string;
  nombre: string;
  tipo: string;
  rangoMinimo?: string | null;
  requeridos?: string | null;
  instructor?: string | null;
  frecuencia?: string | null;
  esteMes?: boolean;
};
export type OrgPost = {
  unidad: string;
  sub?: string | null;
  puesto?: string | null;
  nombre?: string | null;
  indicativo?: string | null;
};
export type Position = {
  fase: string;
  unidad?: string | null;
  puesto?: string | null;
  grado?: string | null;
  curso?: string | null;
  hace?: string | null;
};
export type GearRow = { elemento: string; porGrado: { grado: string; items: string[] }[] };
export type CompanySheets = {
  grados?: CompanyRank[];
  ingresos?: { carrera: string; desde?: string; requisitos?: string; aprueba?: string }[];
  situaciones?: { situacion: string; cuando?: string; implica?: string; sale?: string }[];
  reingreso?: { tiempo: string; grado?: string; cursos?: string; puesto?: string }[];
  cursos?: CompanyCourse[];
  especialidades?: { nombre: string; curso: string }[];
  organigrama?: OrgPost[];
  fases?: { fase: string; nombre: string; gente?: string; arma?: string; cuando?: string; manda?: string }[];
  puestos?: Position[];
  areas?: { area: string; nombre?: string; puesto?: string; hace?: string }[];
  indicativos?: { grupo: string; rol: string; indicativo: string }[];
  frecuencias?: { unidad: string; principal?: string | null; equipos?: string | null }[];
  equipamiento?: GearRow[];
  equipamientoEspecialidad?: { nombre: string; items: string[] }[];
};
export type CompanyMember = {
  id: number;
  clave: string | null;
  nombre: string;
  rango: string | null;
  orden: number;
  division: string | null;
  reserva: boolean;
  equipo: string | null;
  puesto: string | null;
  cursos: string[];
};
export type Company = { sheets: CompanySheets; members: CompanyMember[] };

type Response = { compania: CompanySheets | null; integrantes: CompanyMember[] };

export const COMPANY_REVALIDATE = 60;

export async function fetchCompany(): Promise<Company | null> {
  const data = await fetchPublic<Response>("/public/company", COMPANY_REVALIDATE);
  return data?.compania ? { sheets: data.compania, members: data.integrantes } : null;
}

/** Igual que `plain` del backend: así se comparan nombres, grados y códigos. */
export const key = (value: string | null | undefined) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const slug = (value: string) => key(value).replace(/ /g, "-");

export const sheetUrl = {
  rank: (name: string) => `/compania/rangos#${slug(name)}`,
  course: (code: string) => `/compania/cursos#${slug(code)}`,
};

/** "CURSO DE MEDICO DE COMBATE" -> "Medico de combate" */
export const courseTitle = (name: string) => {
  const short = name.replace(/^curso\s+(de\s+|del\s+)?/i, "").toLowerCase();
  return short.charAt(0).toUpperCase() + short.slice(1);
};

export const findMember = (company: Company, name: string | null | undefined) =>
  name ? company.members.find((m) => key(m.nombre) === key(name) || m.clave === key(name)) : undefined;

/** Quiénes pueden cubrir un curso en misión. La reserva no cuenta. */
export const qualified = (company: Company, code: string) =>
  company.members.filter((m) => !m.reserva && m.cursos.some((c) => key(c) === key(code)));

export type FireTeam = { name: string; callsign: string | null; members: CompanyMember[] };

const isLeader = (m: CompanyMember) => {
  const post = key(m.puesto);
  if (!post.startsWith("lider")) return 2;
  return post.includes("suplente") ? 1 : 0;
};

/** Equipos con su gente, el líder primero. Aparecen solos al asignar a alguien. */
export function fireTeams(company: Company): FireTeam[] {
  const teams = new Map<string, FireTeam>();
  for (const m of company.members) {
    if (!m.equipo) continue;
    const id = key(m.equipo);
    const post = company.sheets.organigrama?.find((p) => key(p.sub) === id && p.indicativo);
    const team = teams.get(id) ?? { name: m.equipo, callsign: post?.indicativo ?? null, members: [] };
    team.members.push(m);
    teams.set(id, team);
  }
  for (const t of teams.values()) {
    t.members.sort((a, b) => isLeader(a) - isLeader(b) || Number(a.reserva) - Number(b.reserva) || b.orden - a.orden);
  }
  return [...teams.values()].sort((a, b) => a.name.localeCompare(b.name, "es"));
}

/** Lo que le toca hacer a una persona, para su perfil. */
export function memberDuties(company: Company, userId: number, rankName: string, courses: string[]) {
  const { sheets } = company;
  const member = company.members.find((m) => m.id === userId);
  const mine = new Set(courses.map(key));
  const posts = (sheets.organigrama ?? []).filter(
    (p) => !key(p.sub).startsWith("equipo") && key(p.unidad) !== "reserva" && findMember(company, p.nombre)?.id === userId,
  );
  return {
    rank: sheets.grados?.find((r) => key(r.nombre) === key(rankName)) ?? null,
    team: member?.equipo ? { name: member.equipo, post: member.puesto } : null,
    posts: [...new Set(posts.map((p) => [p.puesto, p.sub ?? (key(p.puesto).includes(key(p.unidad)) ? null : p.unidad)].filter(Boolean).join(", ")))],
    areas: (sheets.areas ?? []).filter((a) => findMember(company, a.nombre)?.id === userId),
    specialties: (sheets.especialidades ?? [])
      .filter((s) => mine.has(key(s.curso)))
      .map((s) => ({ ...s, hace: sheets.puestos?.find((p) => key(p.curso) === key(s.curso) && p.hace)?.hace ?? null })),
  };
}
export type MemberDuties = ReturnType<typeof memberDuties>;

/** Para el perfil: si la planilla no está disponible, el perfil sale igual. */
export async function fetchDuties(userId: number, rankName: string, courses: string[]) {
  const company = await fetchCompany().catch(() => null);
  return company ? memberDuties(company, userId, rankName, courses) : null;
}
