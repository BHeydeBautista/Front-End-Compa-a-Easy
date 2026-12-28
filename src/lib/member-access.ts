import "server-only";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";

export type MemberAccess = "member" | "outsider" | "guest" | "unknown";

/** Es integrante quien inició sesión y tiene rango, de Aspirante para arriba. */
export async function memberAccess(): Promise<MemberAccess> {
  const session = (await getServerSession(authOptions).catch(() => null)) as {
    accessToken?: string;
    user?: { id?: string; role?: string };
  } | null;
  const id = Number(session?.user?.id);
  if (!session?.accessToken || !(id > 0)) return "guest";
  if (session.user?.role === "super_admin") return "member";

  const base = (process.env.AUTH_BACKEND_URL ?? "http://localhost:3001").replace(/\/+$/, "");
  try {
    const res = await fetch(`${base}/profiles/${id}`, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(50_000),
    });
    if (res.status === 401) return "guest";
    if (!res.ok) return "unknown";
    return ((await res.json()) as { rank: unknown }).rank ? "member" : "outsider";
  } catch {
    return "unknown";
  }
}
