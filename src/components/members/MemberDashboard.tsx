"use client";

import Image from "next/image";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { cn } from "@/lib/utils";
import { CourseShowcase, type CourseEntry } from "@/components/members/CourseShowcase";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { LinkRosterAccount, MemberProgress, type MemberProgressData } from "@/components/members/MemberProgress";
import { PhotoReview } from "@/components/admin/PhotoReview";
import { EditMemberButton } from "@/components/admin/EditMemberButton";
import { ProfilePhoto, type PhotoStatus } from "@/components/members/ProfilePhoto";

export type MemberDashboardCourseCatalog = Record<string, string>;

type Member = {
  nombre: string;
  rango: string;
  rangoImg: string;
  insigniaAlt?: string;
  division?: string;
  categoria?: string;
  cursosAprobados: string[];
  asistencias: {
    misiones: number;
    entrenamientos: number;
  };
  escudoImg?: string;
};

export function MemberDashboard(props: {
  bgSrc: string | null;
  member: Member;
  profile: {
    name: string;
    publicName: string | null;
    role?: string | null;
    steamName: string | null;
    whatsappName: string | null;
    phoneNumber: string | null;
    discord: string | null;
  };
  api: {
    backendBaseUrl: string;
    accessToken: string;
  };
  canEditGallery?: boolean;
  progress?: MemberProgressData | null;
  canLinkRoster?: boolean;
  courseCatalog: MemberDashboardCourseCatalog;
  courseLogos: Record<string, string>;
  readOnly?: boolean;
  showPrivateDetails?: boolean;
  /** Qué le toca hacer según la planilla (se arma en el servidor). */
  roleCard?: ReactNode;
  photo?: PhotoStatus;
  /** Un administrador mirando el perfil: puede editarlo. */
  adminEdit?: { userId: number; isSelf: boolean } | null;
}) {
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const ease = [0.22, 1, 0.36, 1] as const;

  const {
    bgSrc,
    member,
    profile,
    api,
    canEditGallery = false,
    progress = null,
    canLinkRoster = false,
    courseCatalog,
    courseLogos,
    readOnly = false,
    showPrivateDetails = true,
    adminEdit = null,
    roleCard = null,
    photo = { approved: null, pending: null, rejected: false },
  } = props;

  const [form, setForm] = useState(() => ({
    publicName: profile.publicName ?? "",
    steamName: profile.steamName ?? "",
    whatsappName: profile.whatsappName ?? "",
    phoneNumber: profile.phoneNumber ?? "",
    discord: profile.discord ?? "",
  }));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState<string | null>(null);

  const inputClassName =
    "mt-1 w-full rounded-xl border border-foreground/10 bg-background/40 px-3 py-2 text-sm text-foreground placeholder:text-foreground/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/20";

  const labelClassName = "text-xs font-semibold tracking-[0.14em] text-foreground/70 uppercase";

  const canSubmit = useMemo(() => {
    if (readOnly) return false;
    if (saving) return false;
    return true;
  }, [readOnly, saving]);

  async function onSaveProfile() {
    if (readOnly) return;
    if (!canSubmit) return;

    setSaving(true);
    setSaveError(null);
    setSaveOk(null);

    try {
      const response = await fetch(`${api.backendBaseUrl}/auth/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${api.accessToken}`,
        },
        body: JSON.stringify({
          publicName: form.publicName,
          steamName: form.steamName,
          whatsappName: form.whatsappName,
          phoneNumber: form.phoneNumber,
          discord: form.discord,
        }),
      });

      if (response.status === 401 || response.status === 403) {
        window.location.assign("/api/auth/logout?next=/unete");
        return;
      }

      if (!response.ok) {
        const msg = await response.text().catch(() => "");
        setSaveError(msg || "No se pudo guardar los cambios.");
        return;
      }

      setSaveOk("Cambios guardados.");
      router.refresh();
    } catch {
      setSaveError("No se pudo guardar los cambios.");
    } finally {
      setSaving(false);
    }
  }

  const normalizeCourseKey = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/gi, "")
      .toUpperCase();

  const container: Variants = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 12 },
    show: {
      opacity: 1,
      y: 0,
      transition: reduceMotion
        ? { duration: 0.2 }
        : { duration: 0.45, ease, staggerChildren: 0.06 },
    },
  };

  const item: Variants = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 12 },
    show: {
      opacity: 1,
      y: 0,
      transition: reduceMotion ? { duration: 0.2 } : { duration: 0.4, ease },
    },
  };

  const approvedKeySet = new Set(member.cursosAprobados.map((abbr) => normalizeCourseKey(abbr)));

  const toCourseEntry = (abbr: string): CourseEntry => {
    const key = normalizeCourseKey(abbr);
    const logo = courseLogos[key] ?? null;
    const name = courseCatalog[abbr] ?? abbr;
    return { abbr, name, logo };
  };

  const approvedCourses = member.cursosAprobados.map(toCourseEntry);
  const availableCourses = Object.keys(courseCatalog)
    .filter((abbr) => !approvedKeySet.has(normalizeCourseKey(abbr)))
    .map(toCourseEntry);

  const isEditor = String(profile.role ?? "").toLowerCase() === "editor";
  const divisionLine = [member.division, member.categoria, isEditor ? "Editor" : null]
    .filter(Boolean)
    .join(" • ");

  return (
    <main className="group relative min-h-[calc(100vh-64px)] overflow-hidden">
      {bgSrc ? (
        <Image
          src={bgSrc}
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
          priority
          aria-hidden="true"
        />
      ) : null}

      {/* Global overlay: makes the HUD readable without feeling like a single floating card */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/80 via-background/55 to-background/85"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(255,255,255,0.10),transparent_45%),radial-gradient(circle_at_80%_15%,rgba(255,255,255,0.06),transparent_40%)]"
        aria-hidden="true"
      />

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
      >
        {/* Top row */}
        <div className="grid items-start gap-4 lg:grid-cols-[360px_1fr] lg:items-start">
          {/* Left column */}
          <div className="grid gap-4">
            {/* Profile / Identity */}
            <motion.section
              variants={item}
              className={cn(
                "h-fit self-start lg:self-start",
                "relative overflow-hidden",
                "bg-background/30 backdrop-blur supports-[backdrop-filter]:bg-background/20",
                "border border-foreground/10",
                "rounded-2xl"
              )}
            >
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),transparent_55%)]" aria-hidden="true" />

              <div className="relative p-5">
                <div className="flex items-center gap-4">
                  <div className="relative h-16 w-16 shrink-0">
                    <Image
                      src={member.rangoImg}
                      alt={member.insigniaAlt ?? `Rango ${member.rango}`}
                      fill
                      sizes="64px"
                      className="object-contain drop-shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
                      priority
                    />
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-[0.16em] text-foreground/70">
                      {member.rango.toUpperCase()}
                    </p>
                    <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight text-foreground">
                      {member.nombre}
                    </h1>
                    {divisionLine ? (
                      <p className="mt-1 text-sm font-semibold text-foreground/70">
                        {divisionLine}
                      </p>
                    ) : null}
                  </div>
                </div>

                {adminEdit ? <EditMemberButton {...adminEdit} {...api} /> : null}
                {adminEdit?.isSelf ? <PhotoReview {...api} /> : null}

                <ProfilePhoto
                  photo={photo}
                  name={member.nombre}
                  fallback={member.escudoImg ?? "/brand/logo2.png"}
                  api={api}
                  canUpload={!readOnly}
                  removeUserId={adminEdit && !adminEdit.isSelf ? adminEdit.userId : null}
                />
              </div>
            </motion.section>

            {roleCard}

            {showPrivateDetails ? (
              <>
                {progress ? <MemberProgress progress={progress} /> : null}
                {canLinkRoster && !readOnly ? <LinkRosterAccount api={api} /> : null}
                <motion.section
                  variants={item}
                  className={cn(
                    "relative overflow-hidden",
                    "bg-background/30 backdrop-blur supports-[backdrop-filter]:bg-background/20",
                    "border border-foreground/10",
                    "rounded-2xl"
                  )}
                >
                  <div
                    className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),transparent_55%)]"
                    aria-hidden="true"
                  />
                  <div className="relative p-6">
                    <p className="text-sm font-semibold text-foreground">Asistencia a misiones</p>
                    <div className="mt-4 flex items-baseline gap-3">
                      <p className="text-5xl font-semibold tracking-tight text-foreground">
                        {member.asistencias.misiones}
                      </p>
                      <p className="text-sm font-semibold tracking-wide text-foreground/70">MISIONES</p>
                    </div>
                  </div>
                </motion.section>

                <motion.section
                  variants={item}
                  className={cn(
                    "relative overflow-hidden",
                    "bg-background/30 backdrop-blur supports-[backdrop-filter]:bg-background/20",
                    "border border-foreground/10",
                    "rounded-2xl"
                  )}
                >
                  <div
                    className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),transparent_55%)]"
                    aria-hidden="true"
                  />
                  <div className="relative p-6">
                    <p className="text-sm font-semibold text-foreground">Entrenamientos realizados</p>
                    <div className="mt-4 flex items-baseline gap-3">
                      <p className="text-5xl font-semibold tracking-tight text-foreground">
                        {member.asistencias.entrenamientos}
                      </p>
                      <p className="text-sm font-semibold tracking-wide text-foreground/70">SESIONES</p>
                    </div>
                  </div>
                </motion.section>

                <motion.section
                  variants={item}
                  className={cn(
                    "relative overflow-hidden",
                    "bg-background/30 backdrop-blur supports-[backdrop-filter]:bg-background/20",
                    "border border-foreground/10",
                    "rounded-2xl"
                  )}
                >
                  <div
                    className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),transparent_55%)]"
                    aria-hidden="true"
                  />
                  <div className="relative p-6">
                    <p className="text-sm font-semibold text-foreground">Datos del perfil</p>
                    <p className="mt-1 text-xs font-semibold tracking-wide text-foreground/60">
                      {readOnly
                        ? "Información del perfil del miembro."
                        : "Actualizá tu nombre y datos de contacto."}
                    </p>

                    <div className="mt-5 grid gap-4">
                      <div>
                        <label className={labelClassName} htmlFor="profile-public-name">
                          Nombre público
                        </label>
                        <input
                          id="profile-public-name"
                          className={inputClassName}
                          value={form.publicName}
                          onChange={
                            readOnly
                              ? undefined
                              : (e) => setForm((prev) => ({ ...prev, publicName: e.target.value }))
                          }
                          placeholder={profile.name || "Tu nombre"}
                          autoComplete="nickname"
                          disabled={readOnly}
                          readOnly={readOnly}
                        />
                      </div>

                      <div>
                        <label className={labelClassName} htmlFor="profile-phone">
                          Número de teléfono
                        </label>
                        <input
                          id="profile-phone"
                          className={inputClassName}
                          value={form.phoneNumber}
                          onChange={
                            readOnly
                              ? undefined
                              : (e) => setForm((prev) => ({ ...prev, phoneNumber: e.target.value }))
                          }
                          placeholder="Ej: +54 11 1234 5678"
                          autoComplete="tel"
                          disabled={readOnly}
                          readOnly={readOnly}
                        />
                      </div>

                      <div>
                        <label className={labelClassName} htmlFor="profile-discord">
                          Discord
                        </label>
                        <input
                          id="profile-discord"
                          className={inputClassName}
                          value={form.discord}
                          onChange={
                            readOnly
                              ? undefined
                              : (e) => setForm((prev) => ({ ...prev, discord: e.target.value }))
                          }
                          placeholder="Ej: usuario#1234"
                          autoComplete="off"
                          disabled={readOnly}
                          readOnly={readOnly}
                        />
                      </div>

                      <div>
                        <label className={labelClassName} htmlFor="profile-steam">
                          Steam
                        </label>
                        <input
                          id="profile-steam"
                          className={inputClassName}
                          value={form.steamName}
                          onChange={
                            readOnly
                              ? undefined
                              : (e) => setForm((prev) => ({ ...prev, steamName: e.target.value }))
                          }
                          placeholder="Nombre en Steam"
                          autoComplete="off"
                          disabled={readOnly}
                          readOnly={readOnly}
                        />
                      </div>

                      <div>
                        <label className={labelClassName} htmlFor="profile-whatsapp">
                          WhatsApp
                        </label>
                        <input
                          id="profile-whatsapp"
                          className={inputClassName}
                          value={form.whatsappName}
                          onChange={
                            readOnly
                              ? undefined
                              : (e) => setForm((prev) => ({ ...prev, whatsappName: e.target.value }))
                          }
                          placeholder="Nombre en WhatsApp"
                          autoComplete="off"
                          disabled={readOnly}
                          readOnly={readOnly}
                        />
                      </div>

                      <div className="flex items-center gap-3">
                        {!readOnly ? (
                          <>
                            <button
                              type="button"
                              disabled={!canSubmit}
                              onClick={onSaveProfile}
                              className={cn(
                                "inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors",
                                canSubmit
                                  ? "bg-foreground text-background hover:bg-foreground/90"
                                  : "bg-foreground/20 text-foreground/50 cursor-not-allowed"
                              )}
                            >
                              {saving ? "Guardando..." : "Guardar"}
                            </button>

                            {saveOk ? <p className="text-xs font-semibold text-foreground/70">{saveOk}</p> : null}
                            {saveError ? (
                              <p className="text-xs font-semibold text-destructive">{saveError}</p>
                            ) : null}
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </motion.section>
              </>
            ) : null}
          </div>

          {/* Courses */}
          <motion.section
            variants={item}
            className={cn(
              "relative overflow-hidden",
              "bg-background/30 backdrop-blur supports-[backdrop-filter]:bg-background/20",
              "border border-foreground/10",
              "rounded-2xl"
            )}
          >
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),transparent_55%)]" aria-hidden="true" />
            <CourseShowcase approved={approvedCourses} available={availableCourses} showAvailable={showPrivateDetails} />
          </motion.section>
        </div>

      </motion.div>

    </main>
  );
}
