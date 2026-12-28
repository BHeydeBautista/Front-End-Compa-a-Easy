"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Como `router.refresh()`, pero se ve en pantalla. Con Next 16.1 los datos
 * nuevos llegan y no se pintan hasta que cambia algo más en la página: por eso
 * se fuerza un cambio de estado unas veces después de pedirlos.
 */
export function useRefresh() {
  const router = useRouter();
  const [, setTick] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return useCallback(() => {
    router.refresh();
    timers.current.forEach(clearTimeout);
    timers.current = [300, 1_000, 2_500, 6_000, 15_000].map((ms) => setTimeout(() => setTick((n) => n + 1), ms));
  }, [router]);
}
