"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { currentNotices } from "@/lib/notices";
import { NoticeItem } from "@/components/calendar/NoticeBoard";
import { argentinaDate } from "@/lib/schedule";
import { useViewer } from "@/lib/use-member";

/** Los últimos avisos, arriba del perfil propio. Sin avisos no ocupa lugar. */
export function NoticeStrip() {
  const { notices } = useViewer();
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setToday(argentinaDate(Date.now())), 0);
    return () => clearTimeout(timer);
  }, []);
  const shown = today ? currentNotices(notices, today) : [];
  if (!shown.length) return null;
  return (
    <section aria-labelledby="avisos-perfil" className="rounded-2xl border border-leader/60 bg-background/80 px-5 pt-4 backdrop-blur sm:px-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="avisos-perfil" className="text-lg font-semibold text-foreground">
          Avisos
        </h2>
        <Link href="/calendario#avisos" className="text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
          {shown.length > 2 ? `Ver los ${shown.length}` : "Ver calendario"}
        </Link>
      </div>
      <ul className="divide-y divide-foreground/10">
        {shown.slice(0, 2).map((n) => (
          <NoticeItem key={n.id} notice={n} />
        ))}
      </ul>
    </section>
  );
}
