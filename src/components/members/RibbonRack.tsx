"use client";

import { useState } from "react";
import type { CourseEntry } from "@/components/members/CourseShowcase";
import type { Campaign } from "@/lib/campaigns";
import { campaignRibbon, courseRibbon, type Band } from "@/lib/ribbons";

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

const sentence = (name: string) => {
  const text = name.replace(/^curso\s+(de\s+|del\s+)?/i, "").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Pasador del uniforme: una cinta por campaña ganada y por curso aprobado. */
export function RibbonRack({ campaigns, courses, userId }: { campaigns: Campaign[]; courses: CourseEntry[]; userId: number }) {
  const [current, setCurrent] = useState<string | null>(null);
  const ribbons = [
    ...campaigns
      .filter((c) => c.medallas.includes(userId))
      .map((c) => ({ id: `campana-${c.id}`, label: `Campaña ${c.name}`, bands: campaignRibbon(c.emblem) })),
    ...courses.map((c) => ({ id: `curso-${c.abbr}`, label: `Curso: ${sentence(c.name)}`, bands: courseRibbon(c.abbr) })),
  ];
  if (!ribbons.length) return null;
  const shown = ribbons.find((r) => r.id === current);

  return (
    <section aria-labelledby="pasador-titulo" className="rounded-2xl border border-foreground/10 bg-background/70 p-5 backdrop-blur sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="pasador-titulo" className="text-lg font-semibold text-foreground">
          Pasador de cintas
        </h2>
        <p aria-live="polite" className="text-sm text-foreground/80">
          {shown?.label ?? "Tocá una cinta para ver qué es."}
        </p>
      </div>
      <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1 sm:grid-cols-[repeat(auto-fill,5.5rem)]" onMouseLeave={() => setCurrent(null)}>
        {ribbons.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              aria-label={r.label}
              onMouseEnter={() => setCurrent(r.id)}
              onFocus={() => setCurrent(r.id)}
              onClick={() => setCurrent(r.id)}
              className={`block h-7 w-full overflow-hidden rounded-[3px] ring-1 ring-inset ring-black/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground ${
                current === r.id ? "outline-2 outline-offset-1 outline-foreground" : ""
              }`}
            >
              <Ribbon bands={r.bands} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
