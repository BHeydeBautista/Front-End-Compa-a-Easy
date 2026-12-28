import "server-only";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import type { ArmaUnitStatus } from "@/lib/arma-unit";
import type { CampaignsOverview } from "@/lib/campaigns";
import type { Notice } from "@/lib/notices";

export type PlannedCourse = { codigo: string; nombre: string; instructor: string | null; frecuencia: string | null };

export type MemberAccess = "member" | "outsider" | "guest" | "unknown";

type Session = { accessToken?: string; user?: { id?: string; role?: string } } | null;

const currentSession = () => getServerSession(authOptions).catch(() => null) as Promise<Session>;

function fetchAs(session: Session, path: string, fresh = false) {
  const base = (process.env.AUTH_BACKEND_URL ?? "http://localhost:3001").replace(/\/+$/, "");
  return fetch(`${base}${path}`, {
    headers: { Authorization: `Bearer ${session?.accessToken}` },
    ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 60 } }),
    signal: AbortSignal.timeout(50_000),
  });
}

async function accessOf(session: Session): Promise<{ access: MemberAccess; photo: string | null }> {
  const id = Number(session?.user?.id);
  if (!session?.accessToken || !(id > 0)) return { access: "guest", photo: null };
  const isAdmin = session.user?.role === "super_admin";
  try {
    const res = await fetchAs(session, `/profiles/${id}`);
    if (res.status === 401) return { access: "guest", photo: null };
    if (!res.ok) throw new Error(String(res.status));
    const { rank, photoId } = (await res.json()) as { rank: unknown; photoId?: string | null };
    return { access: isAdmin || rank ? "member" : "outsider", photo: photoId ?? null };
  } catch {
    return { access: isAdmin ? "member" : "unknown", photo: null };
  }
}

/** Para las llamadas que hace el navegador. Null si no hay sesión. */
export async function currentApi() {
  const session = await currentSession();
  if (!session?.accessToken) return null;
  return {
    backendBaseUrl: (process.env.AUTH_BACKEND_URL ?? "http://localhost:3001").replace(/\/+$/, ""),
    accessToken: session.accessToken,
    role: String(session.user?.role ?? "").toLowerCase(),
  };
}

/** Quien mira la página y su foto aprobada (para la barra de arriba). */
export const currentViewer = async () => accessOf(await currentSession());

/** Es integrante quien inició sesión y tiene rango, de Aspirante para arriba. */
export async function memberAccess(): Promise<MemberAccess> {
  const session = await currentSession();
  if (session?.accessToken && session.user?.role === "super_admin") return "member";
  return (await accessOf(session)).access;
}

async function fetchForMembers<T>(path: string, fresh = false): Promise<T | null> {
  try {
    const res = await fetchAs(await currentSession(), path, fresh);
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

// El servidor solo se las da a integrantes. Null si no contestó o no tiene permiso.
export const fetchSessions = <T>() => fetchForMembers<T[]>("/sessions");
export const fetchCampaigns = (fresh = false) => fetchForMembers<CampaignsOverview>("/campaigns", fresh);
/** Al momento: un aviso recién publicado lo tienen que ver todos. */
export const fetchNotices = () => fetchForMembers<Notice[]>("/notices", true);
/** Al momento: quien se acaba de unir no tiene que seguir viendo el pedido. */
export const fetchArmaUnit = () => fetchForMembers<ArmaUnitStatus>("/arma-unit/me", true);
/** Cursos que tocan este mes. El servidor solo se los da a instructores y administradores. */
export const fetchMonthPlan = () => fetchForMembers<PlannedCourse[]>("/instructor/plan", true);
export const fetchDiploma = async (id: string) => fetchAs(await currentSession(), `/diplomas/${id}`, true).catch(() => null);
