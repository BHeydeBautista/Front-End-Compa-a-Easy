"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";

type Pending = { id: string; userId: number; name: string; image: string };

const button =
  "inline-flex h-11 flex-1 items-center justify-center rounded-full px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 disabled:opacity-50";

/** Fotos de perfil que esperan el sí de un administrador. Sin pendientes no ocupa lugar. */
export function PhotoReview({ backendBaseUrl, accessToken }: { backendBaseUrl: string; accessToken: string }) {
  const [photos, setPhotos] = useState<Pending[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    apiRequest<Pending[]>(`${backendBaseUrl}/photos/pending`, accessToken)
      .then((rows) => live && setPhotos(rows))
      .catch((e: Error) => live && setError(`No se pudieron cargar las fotos pendientes. ${e.message}`));
    return () => {
      live = false;
    };
  }, [backendBaseUrl, accessToken]);

  const decide = async (photo: Pending, action: "approve" | "reject") => {
    setBusy(photo.id);
    setError(null);
    try {
      await apiRequest(`${backendBaseUrl}/photos/${photo.id}/${action}`, accessToken, { method: "POST" });
      setPhotos((rows) => rows.filter((r) => r.id !== photo.id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (!photos.length && !error) return null;
  return (
    <section className="mt-5 rounded-2xl border border-leader/50 bg-leader/10 p-5" aria-labelledby="fotos-titulo">
      <h2 id="fotos-titulo" className="text-base font-semibold text-foreground">
        {photos.length === 1 ? "Hay 1 foto para revisar" : `Hay ${photos.length} fotos para revisar`}
      </h2>
      <p className="mt-1 text-sm text-foreground/80">Nadie más las ve hasta que las apruebes.</p>
      {error ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-reserve">
          {error}
        </p>
      ) : null}
      <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-5">
        {photos.map((p) => (
          <li key={p.id}>
            <Image src={p.image} alt={`Foto que mandó ${p.name}`} width={320} height={320} unoptimized className="aspect-square w-full rounded-xl object-cover" />
            <p className="mt-2 text-base font-semibold text-foreground">{p.name}</p>
            <div className="mt-2 flex gap-2">
              <button type="button" disabled={busy === p.id} onClick={() => decide(p, "approve")} className={`${button} bg-foreground text-background hover:opacity-90`}>
                Aprobar
              </button>
              <button type="button" disabled={busy === p.id} onClick={() => decide(p, "reject")} className={`${button} border border-foreground/25 text-foreground hover:bg-foreground/10`}>
                Rechazar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
