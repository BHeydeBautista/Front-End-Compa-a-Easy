"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useState } from "react";
import { Medal } from "@/components/campaigns/Medal";
import type { CourseEntry } from "@/components/members/CourseShowcase";
import { DiplomaUpload, type DiplomaOwner } from "@/components/members/DiplomaUpload";
import { campaignDates, mapName, type Campaign } from "@/lib/campaigns";
import { campaignRibbon, courseRibbon, type Band } from "@/lib/ribbons";
import { cn } from "@/lib/utils";

function Ribbon({ bands }: { bands: Band[] }) {
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="block h-full w-full" aria-hidden="true">
      {/* Un pelo más anchas para que no quede una línea entre franjas. */}
      {bands.map((b) => (
        <rect key={b.x} x={b.x} width={b.width + 0.3} height="30" fill={b.color} />
      ))}
      <rect width="100" height="3" fill="#fff" opacity="0.16" />
      <rect y="26" width="100" height="4" fill="#000" opacity="0.28" />
    </svg>
  );
}

type Item = {
  id: string;
  label: string;
  bands: Band[];
  medal: React.ReactNode;
  title: string;
  detail: string | null;
  text: string | null;
  diploma?: string | null;
  courseId?: number;
  link: { href: string; label: string };
};

const sentence = (name: string) => {
  const text = name.replace(/^curso\s+(de\s+|del\s+)?/i, "").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const anchor = (code: string) =>
  code
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/ /g, "-");

/** Una fila de cintas. La que se toca se abre debajo con su medalla completa. */
function Rack({ items, campaign = false, owner = null, open, onOpen }: { items: Item[]; campaign?: boolean; owner?: DiplomaOwner | null; open: string | null; onOpen: (id: string | null) => void }) {
  return (
    <ul
      className={cn(
        // "dense": las cintas que siguen completan la fila y el detalle queda justo debajo.
        "grid grid-flow-row-dense gap-1",
        campaign ? "grid-cols-[repeat(auto-fill,minmax(8.500rem,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,9rem)]" : "grid-cols-[repeat(auto-fill,minmax(4.500rem,1fr))]",
      )}
    >
      {items.map((r) => {
        const isOpen = open === r.id;
        return (
          <Fragment key={r.id}>
            <li>
              <button
                type="button"
                aria-label={r.label}
                aria-expanded={isOpen}
                aria-controls={isOpen ? `${r.id}-medalla` : undefined}
                title={r.label}
                onClick={() => onOpen(isOpen ? null : r.id)}
                className={cn(
                  "block w-full cursor-pointer overflow-hidden rounded-[3px] transition-[filter] hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                  campaign ? "h-11 border-2 border-leader" : "h-7",
                  isOpen && "outline-2 outline-offset-2 outline-foreground",
                )}
              >
                <Ribbon bands={r.bands} />
              </button>
            </li>
            {isOpen ? (
              <li id={`${r.id}-medalla`} className="medalla-abierta col-span-full my-2 flex flex-col items-center gap-5 rounded-xl bg-foreground/[0.06] p-5 text-center sm:flex-row sm:text-left">
                <div className="shrink-0">{r.medal}</div>
                <div className="min-w-0">
                  <p className="text-xl font-semibold tracking-tight text-foreground">{r.title}</p>
                  {r.detail ? <p className="mt-0.5 text-sm text-foreground/75">{r.detail}</p> : null}
                  {r.text ? <p className="mt-2 max-w-prose text-sm leading-6 text-foreground/85">{r.text}</p> : null}
                  <Link href={r.link.href} className="mt-3 inline-block text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
                    {r.link.label}
                  </Link>
                </div>
                {r.diploma !== undefined ? (
                <div className="flex w-full max-w-sm flex-col items-center gap-1 text-center sm:ml-auto sm:w-72 sm:shrink-0">
                {r.diploma ? (
                  <a
                    href={`/api/diploma/${r.diploma}`}
                    target="_blank"
                    rel="noopener"
                    className="group w-full rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- es privado y ya viene achicado */}
                    <img src={`/api/diploma/${r.diploma}`} alt={`Diploma: ${r.title}`} className="w-full rounded-lg border border-foreground/15" />
                    <span className="mt-2 inline-block text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 group-hover:decoration-foreground">
                      Ver diploma en grande
                    </span>
                  </a>
                ) : (
                  <p className="text-sm text-foreground/85">El diploma todavía no está cargado.</p>
                )}
                {owner && r.courseId ? <DiplomaUpload owner={owner} courseId={r.courseId} course={r.title} loaded={Boolean(r.diploma)} /> : null}
                </div>
                ) : null}
              </li>
            ) : null}
          </Fragment>
        );
      })}
    </ul>
  );
}

/** Condecoraciones: arriba las campañas terminadas, con borde dorado; abajo los cursos. */
export function RibbonRack({ campaigns, courses, userId, isSelf, owner = null }: { campaigns: Campaign[]; courses: CourseEntry[]; userId: number; isSelf: boolean; owner?: DiplomaOwner | null }) {
  const [open, setOpen] = useState<string | null>(null);
  const won: Item[] = campaigns
    .filter((c) => c.medallas.includes(userId))
    .map((c) => ({
      id: `campana-${c.id}`,
      label: `Campaña ${c.name}`,
      bands: campaignRibbon(c.emblem),
      medal: <Medal emblem={c.emblem} className="h-44 w-36" />,
      title: `Campaña ${c.name}`,
      detail: [c.map && mapName(c.map), campaignDates(c)].filter(Boolean).join(" · ") || null,
      text: c.description,
      link: { href: "/campanas", label: "Ver campañas" },
    }));
  const passed: Item[] = courses.map((c) => ({
    id: `curso-${anchor(c.abbr)}`,
    label: `Curso: ${sentence(c.name)}`,
    bands: courseRibbon(c.abbr),
    medal: c.logo ? (
      <Image src={c.logo} alt="" width={176} height={176} sizes="176px" className="h-44 w-44 object-contain" />
    ) : (
      <span className="grid h-32 w-32 place-items-center rounded-full border border-foreground/25 text-lg font-semibold text-foreground/80">{c.abbr}</span>
    ),
    title: sentence(c.name),
    detail: `Curso ${c.abbr}`,
    text: c.does ?? null,
    diploma: c.diploma,
    courseId: c.courseId,
    link: { href: `/compania/cursos#${anchor(c.abbr)}`, label: "Ver el curso" },
  }));

  return (
    <section aria-labelledby="condecoraciones-titulo" className="rounded-2xl border border-foreground/10 bg-background/70 p-5 backdrop-blur sm:p-6">
      <h2 id="condecoraciones-titulo" className="text-lg font-semibold text-foreground">
        Condecoraciones
      </h2>
      <p className="mt-1 text-sm text-foreground/75">
        {won.length || passed.length ? "Tocá una cinta para ver la medalla completa." : isSelf ? "Acá van a aparecer tus cintas." : "Todavía no tiene cintas."}
      </p>

      <h3 className="mt-5 text-sm font-semibold text-foreground">Campañas</h3>
      <div className="mt-2">
        {won.length ? (
          <Rack items={won} campaign open={open} onOpen={setOpen} />
        ) : (
          <p className="text-sm text-foreground/75">Ninguna todavía. Se ganan al terminar una campaña.</p>
        )}
      </div>

      {passed.length ? (
        <>
          <h3 className="mt-6 text-sm font-semibold text-foreground">Cursos</h3>
          <div className="mt-2">
            <Rack items={passed} owner={owner} open={open} onOpen={setOpen} />
          </div>
        </>
      ) : null}
    </section>
  );
}
