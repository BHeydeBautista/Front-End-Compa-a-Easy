import "server-only";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import type { CampaignsOverview } from "@/lib/campaigns";

export type MemberAccess = "member" | "outsider" | "guest" | "unknown";

type Session = { accessToken?: string; user?: { id?: string; role?: string } } | null;

const currentSession = () => getServerSession(authOptions).catch(() => null) as Promise<Session>;

function fetchAs(session: Session, path: string) {
  const base = (process.env.AUTH_BACKEND_URL ?? "http://localhost:3001").replace(/\/+$/, "");
  return fetch(`${base}${path}`, {
    headers: { Authorization: `Bearer ${session?.accessToken}` },
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(50_000),
  });
}

/** Es integrante quien inició sesión y tiene rango, de Aspirante para arriba. */
export async function memberAccess(): Promise<MemberAccess> {
  const session = await currentSession();
  const id = Number(session?.user?.id);
  if (!session?.accessToken || !(id > 0)) return "guest";
  if (session.user?.role === "super_admin") return "member";

  try {
    const res = await fetchAs(session, `/profiles/${id}`);
    if (res.status === 401) return "guest";
    if (!res.ok) return "unknown";
    return ((await res.json()) as { rank: unknown }).rank ? "member" : "outsider";
  } catch {
    return "unknown";
  }
}

async function fetchForMembers<T>(path: string): Promise<T | null> {
  try {
    const res = await fetchAs(await currentSession(), path);
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

// El servidor solo se las da a integrantes. Null si no contestó o no tiene permiso.
export const fetchSessions = <T>() => fetchForMembers<T[]>("/sessions");
export const fetchCampaigns = () => fetchForMembers<CampaignsOverview>("/campaigns");
