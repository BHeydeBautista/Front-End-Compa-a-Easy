"use client";

import { useEffect, useState } from "react";
import { RetryButton } from "./RetryButton";

/** Lo que se ve al instante mientras llega un perfil. Si tarda, dice por qué. */
export function ProfileLoading() {
  const [stage, setStage] = useState<"normal" | "waking" | "stuck">("normal");

  useEffect(() => {
    const waking = setTimeout(() => setStage("waking"), 5_000);
    const stuck = setTimeout(() => setStage("stuck"), 65_000);
    return () => {
      clearTimeout(waking);
      clearTimeout(stuck);
    };
  }, []);

  const block = "rounded-2xl border border-foreground/10 bg-foreground/5 motion-safe:animate-pulse";
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <p role="status" className="mb-4 text-sm font-medium text-foreground/80">
        {stage === "normal"
          ? "Cargando perfil…"
          : stage === "waking"
            ? "El servidor se está despertando. Puede tardar hasta un minuto."
            : "El servidor no contestó."}
      </p>
      {stage === "stuck" ? (
        <RetryButton />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[360px_1fr]" aria-hidden="true">
          <div className={`h-[30rem] ${block}`} />
          <div className={`h-[30rem] ${block}`} />
        </div>
      )}
    </div>
  );
}
