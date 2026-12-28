"use client";

import { useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/api-client";

type Row = { userId: number; name: string; diploma: string | null };

const MAX_SIDE = 1600;
const MAX_BASE64 = 650_000;
const button =
  "inline-flex h-11 items-center justify-center rounded-full border border-foreground/20 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-50";

/** Achica la imagen en el navegador: al servidor llega un JPG liviano. */
async function toBase64(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    image.src = url;
    await image.decode().catch(() => {
      throw new Error("Esa imagen no se pudo abrir. Probá con un JPG o PNG.");
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Tu navegador no pudo preparar la imagen.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.88, 0.75, 0.6, 0.45]) {
      const base64 = canvas.toDataURL("image/jpeg", quality).split(",")[1];
      if (base64.length <= MAX_BASE64) return base64;
    }
    throw new Error("La imagen pesa demasiado. Probá con una más chica.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Los diplomas de un curso: uno por cada persona que lo aprobó. */
export function DiplomaManager({ courseId, backendBaseUrl, accessToken }: { courseId: number; backendBaseUrl: string; accessToken: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<Row | null>(null);
  const url = `${backendBaseUrl}/instructor/courses/${courseId}/diplomas`;

  useEffect(() => {
    let live = true;
    apiRequest<Row[]>(url, accessToken)
      .then((r) => live && setRows(r))
      .catch((e: Error) => live && setMessage({ text: e.message, error: true }));
    return () => {
      live = false;
    };
  }, [url, accessToken]);

  const change = async (row: Row, request: () => Promise<{ diploma: string | null }>, done: string) => {
    setBusy(row.userId);
    setMessage(null);
    try {
      const { diploma } = await request();
      setRows((all) => all?.map((r) => (r.userId === row.userId ? { ...r, diploma } : r)) ?? null);
      setMessage({ text: done, error: false });
    } catch (e) {
      setMessage({ text: (e as Error).message, error: true });
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <p role={message?.error ? "alert" : "status"} className="mt-3 text-sm font-semibold text-foreground empty:hidden">
        {message?.text}
      </p>
      {rows?.length ? (
        <ul className="mt-3 divide-y divide-foreground/10 border-y border-foreground/10">
          {rows.map((row) => (
            <li key={row.userId} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-semibold text-foreground">{row.name}</p>
                <p className="text-sm text-foreground/75">{row.diploma ? "Diploma cargado" : "Sin diploma"}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {row.diploma ? (
                  <a href={`/api/diploma/${row.diploma}`} target="_blank" rel="noopener" className={button} aria-label={`Ver el diploma de ${row.name}`}>
                    Ver
                  </a>
                ) : null}
                <button
                  type="button"
                  className={button}
                  disabled={busy !== null}
                  aria-label={`${row.diploma ? "Cambiar" : "Subir"} el diploma de ${row.name}`}
                  onClick={() => {
                    target.current = row;
                    input.current?.click();
                  }}
                >
                  {busy === row.userId ? "Guardando…" : row.diploma ? "Cambiar" : "Subir diploma"}
                </button>
                {row.diploma ? (
                  <button
                    type="button"
                    className={button}
                    disabled={busy !== null}
                    aria-label={`Quitar el diploma de ${row.name}`}
                    onClick={() => {
                      if (confirm(`¿Quitar el diploma de ${row.name}?`)) {
                        change(row, () => apiRequest(`${url}/${row.userId}`, accessToken, { method: "DELETE" }), `Se quitó el diploma de ${row.name}.`);
                      }
                    }}
                  >
                    Quitar
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-foreground/75">{rows ? "Nadie aprobó este curso todavía." : message ? "" : "Cargando…"}</p>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Elegir la imagen del diploma"
        onChange={(e) => {
          const file = e.target.files?.[0];
          const row = target.current;
          e.target.value = "";
          if (file && row) {
            change(
              row,
              async () => apiRequest(`${url}/${row.userId}`, accessToken, { method: "PUT", body: { image: await toBase64(file) } }),
              `Listo: ${row.name} ya puede ver su diploma.`,
            );
          }
        }}
      />
    </>
  );
}
