export type MemberRole = "super_admin" | "moderator" | "editor" | "infraestructura" | "formacion" | "user";
export type MemberDivision = "fenix" | "pegasus";
export type MemberCategory = "oficial" | "suboficial" | "enlistado";

export type AdminCourse = { id: number; code: string; name: string };
export type AdminRank = { id: number; name: string; division?: string | null; sortOrder: number };

export type AdminMember = {
  id: number;
  name: string;
  publicName?: string | null;
  email: string;
  role: MemberRole;
  rankId?: number | null;
  rank?: { id: number; name: string } | null;
  division?: string | null;
  category?: string | null;
  team?: string | null;
  teamRole?: string | null;
  missionAttendanceCount?: number;
  trainingAttendanceCount?: number;
  rosterKey?: string | null;
  linkedAt?: string | null;
  manual?: { fields?: string[]; courses?: Record<string, boolean>; situacion?: string } | null;
  progress?: { situacion?: string | null } | null;
  approvedCourses?: { course: AdminCourse | null }[];
  deletedAt?: string | null;
};

export const ROLE_LABEL: Record<MemberRole, string> = {
  user: "Integrante",
  moderator: "Moderador",
  editor: "Editor de galería",
  formacion: "Instructor (aprueba cursos)",
  infraestructura: "Infraestructura (carga asistencias)",
  super_admin: "Administrador",
};

export const DIVISION_LABEL: Record<MemberDivision, string> = { fenix: "Fénix", pegasus: "Pegasus" };

export const CATEGORY_LABEL: Record<MemberCategory, string> = {
  oficial: "Oficial",
  suboficial: "Suboficial",
  enlistado: "Enlistado",
};

/** Las de la planilla (el backend acepta solo estas). */
export const SITUATION_LABEL: Record<string, string> = {
  Activo: "Activo",
  "Auxiliar (Reserva)": "Reserva",
  Licencia: "Licencia",
  Inactivo: "Inactivo",
};

export const isReserve = (m: AdminMember) => /reserva/i.test(m.progress?.situacion ?? "");

/** Datos que un administrador dejó fijos y la planilla no pisa. */
export const manualCount = ({ manual }: AdminMember) =>
  (manual?.fields?.length ?? 0) + Object.keys(manual?.courses ?? {}).length + (manual?.situacion ? 1 : 0);

export const plain = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\./g, "")
    .toLowerCase();

/** Misma regla que el backend (inferCategoryFromRankName). */
export function categoryForRank(name: string): MemberCategory {
  const rank = plain(name);
  if (/sargento|cabo/.test(rank)) return "suboficial";
  if (/coronel|mayor|capitan|teniente|oficial|comandante/.test(rank)) return "oficial";
  return "enlistado";
}

export const teamNames = (members: AdminMember[]) =>
  [...new Set(members.flatMap((m) => (m.team ? [m.team] : [])))].sort((a, b) => a.localeCompare(b, "es"));

export const divisionLabel = (value: string | null | undefined) =>
  DIVISION_LABEL[value as MemberDivision] ?? "Sin división";
