"use client";

import { useEffect, useState } from "react";
import { formatDate, nextEvent } from "@/lib/schedule";
import { useViewer } from "@/lib/use-member";

const pad = (n: number) => String(n).padStart(2, "0");

export function NextMission() {
  const { notices } = useViewer();
  // La hora se conoce recién en el navegador; hasta entonces se reserva el lugar.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  if (now === null) return <div className="h-[8.5rem]" aria-hidden="true" />;

  const mission = nextEvent(now, notices, "mision");
  const left = Math.max(0, Math.floor((mission.start - now) / 1000));
  const parts = [
    [Math.floor(left / 86400), "días"],
    [Math.floor(left / 3600) % 24, "horas"],
    [Math.floor(left / 60) % 60, "min"],
    [left % 60, "seg"],
  ] as const;

  return (
    <div className="min-h-[8.5rem]">
      <p className="text-sm font-medium text-foreground/85">
        {left ? "Próxima misión" : "Misión en curso"}:{" "}
        <time dateTime={new Date(mission.start).toISOString()} className="font-semibold text-foreground">
          {formatDate(mission.date, { weekday: "long", day: "numeric", month: "long" })}, {mission.time}
        </time>{" "}
        (Argentina)
      </p>
      {left ? (
        <div className="mt-3 flex justify-center gap-2 sm:gap-3" aria-hidden="true">
          {parts.map(([value, label]) => (
            <div key={label} className="w-[4.25rem] rounded-xl border border-foreground/15 bg-background/60 py-2.5 backdrop-blur sm:w-20">
              <p className="text-2xl font-bold tabular-nums text-foreground sm:text-3xl">{pad(value)}</p>
              <p className="text-xs text-foreground/70">{label}</p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
