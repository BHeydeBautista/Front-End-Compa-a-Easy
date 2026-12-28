/* eslint-disable @typescript-eslint/no-explicit-any */
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { MemberDashboard, type MemberDashboardCourseCatalog } from "@/components/members/MemberDashboard";
import type { MemberProgressData } from "@/components/members/MemberProgress";
import { MemberRole } from "@/components/members/MemberRole";
import type { PhotoStatus } from "@/components/members/ProfilePhoto";
import { fetchDuties } from "@/lib/company";
import { cloudinaryImageUrl } from "@/lib/cloudinary";
import { resolveRankImage } from "@/lib/rank-images";
import fs from "node:fs";
import path from "node:path";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const normalizeKey = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/gi, "")
    .toUpperCase();

function buildPublicImageIndex(rootRelativeToPublic: string) {
  const directPublicDir = path.join(process.cwd(), "public");
  const publicDir = fs.existsSync(directPublicDir)
    ? directPublicDir
    : path.join(process.cwd(), "Frontend", "public");
  const absoluteRoot = path.join(publicDir, ...rootRelativeToPublic.split("/"));
  const entries: Array<{ key: string; src: string }> = [];

  const walk = (absDir: string, relDir: string) => {
    let dirents: fs.Dirent[] = [];
    try {
      dirents = fs.readdirSync(absDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const d of dirents) {
      if (d.isDirectory()) {
        walk(path.join(absDir, d.name), path.posix.join(relDir, d.name));
        continue;
      }

      if (!d.isFile()) continue;
      if (!d.name.toLowerCase().endsWith(".png")) continue;

      const fileBase = d.name.slice(0, -4); // without .png
      const normalized = normalizeKey(fileBase.replace(/\.1$/, ""));
      const src = path.posix.join("/", rootRelativeToPublic, relDir, d.name).replace(/\\/g, "/");

      entries.push({ key: normalized, src });
    }
  };

  walk(absoluteRoot, "");

  const map: Record<string, string> = {};
  for (const entry of entries) {
    // Prefer the non-.1 variant if both exist.
    if (!(entry.key in map) || !map[entry.key]?.includes(".png")) {
      map[entry.key] = entry.src;
    }
    // If current path is a .png already and existing is a .1.png, override.
    if (entry.src.endsWith(".png") && map[entry.key]?.includes(".1.png")) {
      map[entry.key] = entry.src;
    }
  }

  return map;
}

const courseLogoByKey = buildPublicImageIndex("img/Cursos");

function resolveCourseLogo(courseCode: string) {
  const key = normalizeKey(courseCode);
  return courseLogoByKey[key] ?? null;
}

type AdminProfileResponse = {
  user: Omit<PublicProfileResponse, "courses"> & {
    publicName: string | null;
    role: string;
    steamName: string | null;
    whatsappName: string | null;
    phoneNumber: string | null;
    discord: string | null;
    missionAttendanceCount: number;
    trainingAttendanceCount: number;
    progress?: MemberProgressData | null;
    photo?: PhotoStatus;
  };
  courses: {
    approved: Array<{ course: { code: string; name: string } | null }>;
    available: Array<{ code: string; name: string }>;
  };
};

type PublicProfileResponse = {
  id: number;
  name: string;
  category: string | null;
  division: string | null;
  rank: { id: number; name: string } | null;
  photoId?: string | null;
  backgroundPublicId?: string | null;
  courses: {
    approved: Array<{ code: string; name: string }>;
  };
};

function prettyDivision(value: string | null | undefined) {
  const v = String(value ?? "").toLowerCase();
  if (v === "fenix") return "Fenix";
  if (v === "pegasus") return "Pegasus";
  return value ?? "";
}

function prettyCategory(value: string | null | undefined) {
  const v = String(value ?? "").toLowerCase();
  if (v === "oficial") return "Oficial";
  if (v === "suboficial") return "SubOficial";
  if (v === "enlistado") return "Enlistado";
  return "";
}

// El servidor gratuito puede tardar cerca de un minuto en despertarse.
export const maxDuration = 60;

export default async function UsuarioPerfilPublicoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = Number(id);
  if (!Number.isFinite(userId) || userId <= 0) {
    redirect("/dashboard");
  }

  let session = null;
  try {
    session = await getServerSession(authOptions);
  } catch {
    session = null;
  }
  if (!session) redirect("/api/auth/logout?next=/unete");

  const backendBaseUrl = (
    process.env.AUTH_BACKEND_URL ??
    (process.env.NODE_ENV !== "production" ? "http://localhost:3001" : "")
  ).replace(/\/+$/, "");

  const accessToken = (session as any).accessToken as string | undefined;
  if (!backendBaseUrl || !accessToken) {
    redirect("/api/auth/logout?next=/unete");
  }

  // El administrador ve el perfil completo, igual que su dueño, y lo puede editar.
  const sessionUser = (session as any).user;
  const isAdmin = String(sessionUser?.role ?? "").toLowerCase() === "super_admin";
  const endpoint = isAdmin ? `/users/${userId}/courses/dashboard` : `/profiles/${userId}`;

  const response = await fetch(`${backendBaseUrl}${endpoint}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(50_000),
  });

  if (response.status === 401 || response.status === 403) {
    redirect("/api/auth/logout?next=/unete");
  }

  if (response.status === 404) redirect("/dashboard");
  if (!response.ok) throw new Error(`El servidor respondió ${response.status}`);

  const json = (await response.json()) as PublicProfileResponse | AdminProfileResponse;
  const full = "user" in json ? json : null;
  const data = "user" in json ? json.user : json;
  const approved =
    "user" in json
      ? json.courses.approved.flatMap((a) => (a.course ? [a.course] : []))
      : (json.courses?.approved ?? []);
  const available = full?.courses.available ?? [];
  const courseCatalog: MemberDashboardCourseCatalog = {};
  for (const c of [...approved, ...available]) {
    if (c?.code) courseCatalog[c.code] = c.name ?? c.code;
  }

  const courseLogos: Record<string, string> = {};
  for (const code of Object.keys(courseCatalog)) {
    const src = resolveCourseLogo(code);
    if (src) {
      courseLogos[normalizeKey(code)] = src;
    }
  }

  const rankName = data.rank?.name ?? "";
  const divisionRaw = data.division ?? null;
  const backgroundSrc = cloudinaryImageUrl(data.backgroundPublicId, {
    w: 1920,
    h: 1080,
    crop: "fill",
  });

  const duties = await fetchDuties(userId, rankName, approved.map((c) => c.code));
  const photo = full?.user.photo ?? { approved: data.photoId ?? null, pending: null, rejected: false };

  return (
    <MemberDashboard
      photo={photo}
      roleCard={duties ? <MemberRole duties={duties} isSelf={Number(sessionUser?.id) === userId} /> : null}
      bgSrc={backgroundSrc ?? "/img/20260123233002_1.jpg"}
      member={{
        nombre: data.name ?? "Usuario",
        rango: rankName || "Sin rango",
        rangoImg: resolveRankImage(rankName, divisionRaw),
        division: prettyDivision(data.division),
        categoria: prettyCategory(data.category),
        cursosAprobados: approved.map((c) => c.code).filter(Boolean),
        asistencias: {
          misiones: full?.user.missionAttendanceCount ?? 0,
          entrenamientos: full?.user.trainingAttendanceCount ?? 0,
        },
        escudoImg: "/brand/logo2.png",
      }}
      profile={{
        name: data.name ?? "",
        publicName: full?.user.publicName ?? null,
        role: full?.user.role ?? null,
        steamName: full?.user.steamName ?? null,
        whatsappName: full?.user.whatsappName ?? null,
        phoneNumber: full?.user.phoneNumber ?? null,
        discord: full?.user.discord ?? null,
      }}
      api={{
        backendBaseUrl,
        accessToken,
      }}
      courseCatalog={courseCatalog}
      courseLogos={courseLogos}
      readOnly
      showPrivateDetails={isAdmin}
      progress={full?.user.progress ?? null}
      adminEdit={isAdmin ? { userId, isSelf: Number(sessionUser?.id) === userId } : null}
    />
  );
}
