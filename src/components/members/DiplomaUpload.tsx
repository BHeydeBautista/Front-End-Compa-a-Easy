"use client";

import { useRefresh } from "@/lib/use-refresh";
import { useRef, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { diplomaToBase64 } from "@/lib/diploma-image";
import { cn } from "@/lib/utils";

export type DiplomaOwner = { userId: number; backendBaseUrl: string; accessToken: string };

/** Cada uno carga la imagen de su propio diploma. */
export function DiplomaUpload({ owner, courseId, course, loaded, className }: { owner: DiplomaOwner; courseId: number; course: string; loaded: boolean; className?: string }) {
  const refresh = useRefresh();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`${owner.backendBaseUrl}/instructor/courses/${courseId}/diplomas/${owner.userId}`, owner.accessToken, {
        method: "PUT",
        body: { image: await diplomaToBase64(file) },
      });
      refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={busy}
        aria-label={`${loaded ? "Cambiar" : "Subir"} mi diploma: ${course}`}
        onClick={() => input.current?.click()}
        className={cn(
          "min-h-11 cursor-pointer rounded text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-50",
          className,
        )}
      >
        {busy ? "Subiendo…" : loaded ? "Cambiar diploma" : "Subir diploma"}
      </button>
      {error ? (
        <p role="alert" className="text-sm font-semibold text-reserve">
          {error}
        </p>
      ) : null}
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={`Imagen del diploma: ${course}`}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) upload(file);
        }}
      />
    </>
  );
}
