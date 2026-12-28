"use client";

import Image from "next/image";
import { Camera } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { apiRequest } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export type PhotoStatus = { approved: string | null; pending: string | null; rejected: boolean };

const SIZE = 640;
const CANT_OPEN = "Esa imagen no se pudo abrir. Probá con un JPG o PNG.";
const secondary =
  "inline-flex h-11 items-center justify-center rounded-full border border-foreground/20 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 disabled:opacity-50";
const primary =
  "inline-flex h-11 items-center justify-center rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-50";

/** Recorta y achica en el navegador: al servidor solo llega un cuadrado liviano. */
async function cropToBase64(src: string, area: Area) {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(CANT_OPEN));
    img.src = src;
  });
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(SIZE, Math.round(area.width));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no pudo preparar la imagen.");
  ctx.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
}

export function ProfilePhoto({
  photo,
  name,
  fallback,
  api,
  canUpload,
  removeUserId,
}: {
  photo: PhotoStatus;
  name: string;
  fallback: string;
  api: { backendBaseUrl: string; accessToken: string };
  /** La persona mirando su propio perfil. */
  canUpload: boolean;
  /** Un administrador mirando el perfil de otro puede quitarle la foto. */
  removeUserId?: number | null;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState(photo);
  const [src, setSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!src) return;
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, [src]);

  const close = () => {
    if (src) URL.revokeObjectURL(src);
    setSrc(null);
    setError(null);
  };

  const run = async (request: () => Promise<PhotoStatus>) => {
    setBusy(true);
    setError(null);
    try {
      setStatus(await request());
      close();
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const url = `${api.backendBaseUrl}/photos`;
  const pick = async (file: File | undefined) => {
    if (!file) return;
    const picked = URL.createObjectURL(file);
    try {
      const probe = new window.Image();
      probe.src = picked;
      await probe.decode();
    } catch {
      URL.revokeObjectURL(picked);
      setError(CANT_OPEN);
      return;
    }
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setArea(null);
    setError(null);
    setSrc(picked);
  };
  const remove = (path: string) => {
    if (confirm("¿Quitar la foto de perfil?")) run(() => apiRequest<PhotoStatus>(`${url}/${path}`, api.accessToken, { method: "DELETE" }));
  };

  return (
    <div className="mt-5">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/5">
        <Image
          src={status.approved ? `/api/foto/${status.approved}` : fallback}
          alt={status.approved ? `Foto de ${name}` : ""}
          fill
          unoptimized={Boolean(status.approved)}
          sizes="360px"
          className={status.approved ? "object-cover" : "object-contain p-12"}
          priority
        />
      </div>

      {canUpload ? (
        <div className="mt-3">
          <p role="status" className="text-sm leading-6 text-foreground/80 empty:hidden">
            {status.pending
              ? "Tu foto nueva espera la aprobación de un administrador. Hasta entonces no la ve nadie más."
              : status.rejected
                ? "La última foto no se aprobó. Probá con otra captura de Arma."
                : ""}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={secondary} disabled={busy} onClick={() => input.current?.click()}>
              <Camera className="mr-2 h-4 w-4" aria-hidden="true" />
              {status.approved || status.pending ? "Cambiar foto" : "Subir captura de Arma"}
            </button>
            {status.approved || status.pending ? (
              <button type="button" className={secondary} disabled={busy} onClick={() => remove("mine")}>
                Quitar
              </button>
            ) : null}
          </div>
          <input
            ref={input}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label="Elegir foto de perfil"
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      ) : removeUserId && status.approved ? (
        <button type="button" className={cn(secondary, "mt-3")} disabled={busy} onClick={() => remove(`user/${removeUserId}`)}>
          Quitar foto
        </button>
      ) : null}
      {error && !src ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-reserve">
          {error}
        </p>
      ) : null}

      {src ? (
        <dialog
          ref={dialog}
          aria-labelledby="foto-titulo"
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) close();
          }}
          className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-foreground/15 bg-background p-5 text-foreground backdrop:bg-black/70"
        >
          <h2 id="foto-titulo" className="text-lg font-semibold">
            Encuadrá tu foto
          </h2>
          <p className="mt-1 text-sm text-foreground/70">
            Tiene que ser una captura de tu personaje en Arma. Arrastrá para moverla.
          </p>
          <div className="relative mt-4 h-[min(20rem,50vh)] overflow-hidden rounded-xl bg-black">
            <Cropper
              image={src}
              crop={crop}
              zoom={zoom}
              aspect={1}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, pixels) => setArea(pixels)}
            />
          </div>
          <label className="mt-4 flex items-center gap-4 text-sm font-medium text-foreground/80">
            Acercar
            <input type="range" min={1} max={4} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="h-11 w-full" />
          </label>
          {error ? (
            <p role="alert" className="mt-1 text-sm font-semibold text-reserve">
              {error}
            </p>
          ) : null}
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className={secondary} disabled={busy} onClick={close}>
              Cancelar
            </button>
            <button
              type="button"
              className={primary}
              disabled={busy || !area}
              onClick={() =>
                area &&
                run(async () =>
                  apiRequest<PhotoStatus>(`${url}/mine`, api.accessToken, { method: "POST", body: { image: await cropToBase64(src, area) } }),
                )
              }
            >
              {busy ? "Subiendo…" : "Usar esta foto"}
            </button>
          </div>
        </dialog>
      ) : null}
    </div>
  );
}
