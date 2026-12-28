"use client";

import { useRefresh } from "@/lib/use-refresh";
import { useEffect } from "react";

/** Vuelve a pedir la página cada minuto, solo mientras se está mirando. */
export function AutoRefresh() {
  const refresh = useRefresh();
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 60_000);
    return () => clearInterval(timer);
  }, [refresh]);
  return null;
}
