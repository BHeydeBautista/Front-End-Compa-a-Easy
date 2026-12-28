import "server-only";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import type { ComponentProps } from "react";
import { authOptions } from "@/auth";
import type { MemberDashboard } from "@/components/members/MemberDashboard";
import type { MemberProgressData } from "@/components/members/MemberProgress";
import { MemberRole } from "@/components/members/MemberRole";
import type { PhotoStatus } from "@/components/members/ProfilePhoto";
import { cloudinaryImageUrl } from "@/lib/cloudinary";
import { fetchDuties } from "@/lib/company";
import { courseLogo } from "@/lib/course-logos";
import { fetchArmaUnit, fetchCampaigns } from "@/lib/member-access";
import { resolveRankImage } from "@/lib/rank-images";

type Course = { code: string; name: string };
type Person = {
  id: number;
  name: string;
  category: string | null;
  division: string | null;
  rank: { id: number; name: string } | null;
  backgroundPublicId?: string | null;
};
// Lo que ven la persona misma y los administradores.
type FullProfile = {
  user: Person & {
    publicName: string | null;
    role: string;
    steamName: string | null;
    whatsappName: string | null;
    phoneNumber: string | null;
    discord: string | null;
    photo?: PhotoStatus;
    missionAttendanceCount: number;
    trainingAttendanceCount: number;
    progress?: MemberProgressData | null;
    inRoster?: boolean;
  };
  courses: {
    approved: { course: (Course & { id: number }) | null }[];
    available: Course[];
    diplomas?: { id: string; courseId: number }[];
  };
};
// Lo que ve cualquier otro integrante.
type PublicProfile = Person & { photoId?: string | null; courses: { approved: Course[] } };

const DIVISIONS: Record<string, string> = { fenix: "Fénix", pegasus: "Pegasus" };
const CATEGORIES: Record<string, string> = { oficial: "Oficial", suboficial: "Suboficial", enlistado: "Enlistado" };
const LOGOUT = "/api/auth/logout?next=/unete";

export async function profileSession() {
  const session = (await getServerSession(authOptions).catch(() => null)) as {
    accessToken?: string;
    user?: { id?: string; role?: string };
  } | null;
  const id = Number(session?.user?.id);
  if (!session?.accessToken || !(id > 0)) redirect(LOGOUT);
  return { id, role: String(session.user?.role ?? "").toLowerCase(), accessToken: session.accessToken };
}

/** Arma el perfil de una persona según quién lo mira. */
export async function loadProfile(
  viewer: Awaited<ReturnType<typeof profileSession>>,
  userId: number,
): Promise<ComponentProps<typeof MemberDashboard>> {
  const backendBaseUrl = (process.env.AUTH_BACKEND_URL ?? "http://localhost:3001").replace(/\/+$/, "");
  const isSelf = viewer.id === userId;
  const isAdmin = viewer.role === "super_admin";

  const campaignsPromise = fetchCampaigns();
  const unitPromise = isSelf ? fetchArmaUnit() : null;
  const response = await fetch(
    `${backendBaseUrl}${isSelf || isAdmin ? `/users/${userId}/courses/dashboard` : `/profiles/${userId}`}`,
    {
      headers: { Authorization: `Bearer ${viewer.accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(50_000),
    },
  );
  if (response.status === 401 || response.status === 403) redirect(LOGOUT);
  if (response.status === 404) redirect(isSelf ? LOGOUT : "/miembros");
  if (!response.ok) throw new Error(`El servidor respondió ${response.status}`);

  const json = (await response.json()) as FullProfile | PublicProfile;
  const full = "user" in json ? json.user : null;
  const person: Person = "user" in json ? json.user : json;
  const approved =
    "user" in json ? json.courses.approved.flatMap((a) => (a.course ? [a.course] : [])) : json.courses.approved;
  const available = "user" in json ? json.courses.available : [];
  // Código de curso -> diploma. Solo llega a la persona misma y a los administradores.
  const diplomas = new Map<string, string | null>();
  const ids = new Map<string, number>();
  if ("user" in json) {
    for (const { course } of json.courses.approved) {
      if (!course) continue;
      ids.set(course.code, course.id);
      diplomas.set(course.code, json.courses.diplomas?.find((d) => d.courseId === course.id)?.id ?? null);
    }
  }
  const done = new Set(approved.map((c) => c.code));
  const entry = (c: Course) => ({ abbr: c.code, name: c.name || c.code, logo: courseLogo(c.code) });

  const rank = person.rank?.name ?? "";
  const [duties, overview, armaUnit] = await Promise.all([
    fetchDuties(userId, rank, approved.map((c) => c.code)),
    campaignsPromise,
    unitPromise,
  ]);
  const does = new Map(duties?.specialties.map((s) => [s.curso, s.hace]));

  return {
    userId,
    isSelf,
    isAdmin,
    api: { backendBaseUrl, accessToken: viewer.accessToken },
    bgSrc:
      cloudinaryImageUrl(person.backgroundPublicId, { w: 1920, h: 1080, crop: "fill" }) ?? "/img/20260123233002_1.jpg",
    name: full?.publicName?.trim() || person.name || "Usuario",
    rank: rank || "Sin rango",
    rankImage: resolveRankImage(rank, person.division),
    line: [
      DIVISIONS[String(person.division).toLowerCase()],
      CATEGORIES[String(person.category).toLowerCase()],
      duties?.team?.name,
    ].filter((v): v is string => Boolean(v)),
    photo: full?.photo ?? {
      approved: ("photoId" in person ? (person as PublicProfile).photoId : null) ?? null,
      pending: null,
      rejected: false,
    },
    approved: approved.map((c) => ({ ...entry(c), does: does.get(c.code) ?? null, diploma: diplomas.get(c.code), courseId: ids.get(c.code) })),
    available: available.filter((c) => !done.has(c.code)).map(entry),
    contact: full && {
      name: full.name,
      publicName: full.publicName ?? "",
      steamName: full.steamName ?? "",
      whatsappName: full.whatsappName ?? "",
      phoneNumber: full.phoneNumber ?? "",
      discord: full.discord ?? "",
    },
    attendance: full && { missions: full.missionAttendanceCount, trainings: full.trainingAttendanceCount },
    progress: full?.progress ?? null,
    canLinkRoster: isSelf && full?.inRoster === false,
    roleCard: duties ? <MemberRole duties={duties} isSelf={isSelf} /> : null,
    overview,
    armaUnit,
  };
}
