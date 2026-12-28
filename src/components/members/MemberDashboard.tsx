"use client";

import Image from "next/image";
import { Camera } from "lucide-react";
import { useEffect, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { EditMemberButton } from "@/components/admin/EditMemberButton";
import { PhotoReview } from "@/components/admin/PhotoReview";
import { NextEventCard } from "@/components/calendar/NextEventCard";
import { NoticeStrip } from "@/components/calendar/NoticeStrip";
import { ArmaUnitCard } from "@/components/members/ArmaUnitCard";
import { ContactForm, type Contact } from "@/components/members/ContactForm";
import { CourseShowcase, type CourseEntry } from "@/components/members/CourseShowcase";
import { LinkRosterAccount, MemberPromotion, MemberRecord, type MemberProgressData } from "@/components/members/MemberProgress";
import { ProfilePhoto, type PhotoStatus } from "@/components/members/ProfilePhoto";
import { RibbonRack } from "@/components/members/RibbonRack";
import type { ArmaUnitStatus } from "@/lib/arma-unit";
import type { CampaignsOverview } from "@/lib/campaigns";
import { updateViewer } from "@/lib/use-member";
import { cn } from "@/lib/utils";

type Props = {
  userId: number;
  isSelf: boolean;
  isAdmin: boolean;
  api: { backendBaseUrl: string; accessToken: string };
  bgSrc: string;
  name: string;
  rank: string;
  rankImage: string;
  /** División, categoría y equipo. */
  line: string[];
  photo: PhotoStatus;
  approved: CourseEntry[];
  available: CourseEntry[];
  /** Solo para la persona misma y los administradores. */
  contact: Contact | null;
  attendance: { missions: number; trainings: number } | null;
  progress: MemberProgressData | null;
  canLinkRoster: boolean;
  /** Qué le toca hacer según la planilla (se arma en el servidor). */
  roleCard: ReactNode;
  overview: CampaignsOverview | null;
  /** Solo en el perfil propio. */
  armaUnit: ArmaUnitStatus | null;
};

type TabId = "resumen" | "cursos" | "datos";

// La pestaña va en la dirección (#cursos): se puede compartir y sobrevive a recargar.
const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};
const openTab = (id: TabId) => window.location.replace(`#${id}`);

export function MemberDashboard(props: Props) {
  const { userId, isSelf, isAdmin, api, name, photo, approved, available, contact, attendance, overview } = props;
  const hash = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => "");

  // Cada uno carga sus diplomas; los de los demás, el instructor del curso.
  const owner = isSelf ? { userId, ...api } : null;
  const photoId = photo.approved;
  useEffect(() => {
    if (isSelf) updateViewer({ photo: photoId });
  }, [isSelf, photoId]);

  const tabs: { id: TabId; label: string }[] = [
    { id: "resumen", label: "Resumen" },
    { id: "cursos", label: `Cursos (${approved.length})` },
    ...(contact ? [{ id: "datos" as const, label: isSelf ? "Mis datos" : "Datos" }] : []),
  ];
  const tab = tabs.find((t) => t.id === hash)?.id ?? "resumen";

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = tabs[(tabs.findIndex((t) => t.id === tab) + step + tabs.length) % tabs.length].id;
    openTab(next);
    document.getElementById(`pestana-${next}`)?.focus();
  };

  const campaigns = overview?.campanas ?? [];
  const medals = campaigns.filter((c) => c.medallas.includes(userId)).length;
  const stats: [number, string][] = [
    ...(attendance
      ? ([
          [attendance.missions, attendance.missions === 1 ? "misión" : "misiones"],
          [attendance.trainings, attendance.trainings === 1 ? "entrenamiento" : "entrenamientos"],
        ] as [number, string][])
      : []),
    [approved.length, approved.length === 1 ? "curso" : "cursos"],
    ...(overview ? ([[medals, medals === 1 ? "medalla" : "medallas"]] as [number, string][]) : []),
  ];

  return (
    <main className="relative min-h-[calc(100vh-64px)]">
      <div className="absolute inset-x-0 top-0 h-96 overflow-hidden" aria-hidden="true">
        <Image src={props.bgSrc} alt="" fill sizes="100vw" className="object-cover" priority />
        <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-background/65 to-background" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-4 pb-14 pt-8 sm:px-6 sm:pt-12">
        <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="relative h-28 w-28 shrink-0 sm:h-36 sm:w-36">
              <div className="relative h-full w-full overflow-hidden rounded-2xl border border-foreground/15 bg-background/70">
                <Image
                  src={photo.approved ? `/api/foto/${photo.approved}` : "/brand/logo2.png"}
                  alt={photo.approved ? `Foto de ${name}` : ""}
                  fill
                  unoptimized={Boolean(photo.approved)}
                  sizes="144px"
                  className={photo.approved ? "object-cover" : "object-contain p-5"}
                  priority
                />
              </div>
              {isSelf ? (
                <button
                  type="button"
                  onClick={() => openTab("datos")}
                  aria-label="Cambiar foto"
                  title="Cambiar foto"
                  className="absolute -bottom-2 -right-2 grid h-11 w-11 place-items-center rounded-full border border-foreground/15 bg-background text-foreground transition-colors hover:bg-foreground hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-base font-semibold text-foreground">
                <Image src={props.rankImage} alt="" width={40} height={40} className="h-10 w-10 object-contain" priority />
                {props.rank}
              </p>
              <h1 className="mt-1 break-words text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{name}</h1>
              {props.line.length ? <p className="mt-1 text-sm font-medium text-foreground/85">{props.line.join(" · ")}</p> : null}
            </div>
          </div>

          <dl className="flex flex-wrap gap-x-8 gap-y-3">
            {stats.map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-sm text-foreground/80">{label}</dt>
                <dd className="text-3xl font-semibold tabular-nums tracking-tight text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </header>

        {isAdmin ? (
          <div className="mt-5 max-w-sm">
            <EditMemberButton userId={userId} isSelf={isSelf} {...api} />
            {isSelf ? <PhotoReview {...api} /> : null}
          </div>
        ) : null}

        <div role="tablist" aria-label="Secciones del perfil" onKeyDown={onKeyDown} className="mt-8 flex gap-1 border-b border-foreground/15">
          {tabs.map((t) => (
            <button
              key={t.id}
              id={`pestana-${t.id}`}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              aria-controls="panel-perfil"
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => openTab(t.id)}
              className={cn(
                "-mb-px h-12 border-b-2 px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground/50 sm:px-5",
                tab === t.id ? "border-leader text-foreground" : "border-transparent text-foreground/70 hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div id="panel-perfil" role="tabpanel" aria-labelledby={`pestana-${tab}`} className="mt-6 grid gap-4">
          {tab === "resumen" ? (
            <>
              {props.canLinkRoster ? <LinkRosterAccount api={api} /> : null}
              {props.armaUnit ? <ArmaUnitCard initial={props.armaUnit} api={api} /> : null}
              {isSelf ? <NoticeStrip /> : null}
              {isSelf ? <NextEventCard /> : null}
              <RibbonRack campaigns={campaigns} courses={approved} userId={userId} isSelf={isSelf} owner={owner} />
              <div className={cn("grid items-start gap-4", props.progress && props.roleCard && "lg:grid-cols-2")}>
                {props.progress ? (
                  <div className="grid gap-4">
                    <MemberPromotion progress={props.progress} />
                    <MemberRecord progress={props.progress} />
                  </div>
                ) : null}
                {props.roleCard}
              </div>
            </>
          ) : null}

          {tab === "cursos" ? (
            <section aria-label="Cursos" className="rounded-2xl border border-foreground/10 bg-background/70">
              <CourseShowcase approved={approved} available={available} showAvailable={contact !== null} owner={owner} />
            </section>
          ) : null}

          {tab === "datos" && contact ? (
            <div className="grid items-start gap-4 lg:grid-cols-[20rem_1fr]">
              <section aria-labelledby="foto-perfil-titulo" className="rounded-2xl border border-foreground/10 bg-background/70 p-5 sm:p-6">
                <h2 id="foto-perfil-titulo" className="text-lg font-semibold text-foreground">
                  Foto de perfil
                </h2>
                <ProfilePhoto
                  photo={photo}
                  name={name}
                  fallback="/brand/logo2.png"
                  api={api}
                  canUpload={isSelf}
                  removeUserId={isAdmin && !isSelf ? userId : null}
                />
              </section>
              <ContactForm contact={contact} api={api} readOnly={!isSelf} />
            </div>
          ) : null}

        </div>
      </div>
    </main>
  );
}
