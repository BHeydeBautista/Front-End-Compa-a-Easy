"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

type Viewer = { member: boolean; photo: string | null };
const NOBODY: Viewer = { member: false, photo: null };

// Una sola consulta por cuenta aunque la pidan el menú, la portada y el pie.
let asked: { token: string; answer: Promise<Viewer> } | null = null;

// Se recuerda 10 minutos en la pestaña para no preguntar en cada página que se abre.
const STORE = "quien-mira";
const KEEP_MS = 10 * 60_000;
const PHOTO_EVENT = "foto-de-perfil";

function remembered(token: string): Viewer | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "null") as (Viewer & { token: string; at: number }) | null;
    return saved?.token === token.slice(-24) && Date.now() - saved.at < KEEP_MS ? { member: saved.member, photo: saved.photo } : null;
  } catch {
    return null;
  }
}

function remember(token: string, viewer: Viewer) {
  try {
    sessionStorage.setItem(STORE, JSON.stringify({ ...viewer, token: token.slice(-24), at: Date.now() }));
  } catch {
    // Sin almacenamiento se pregunta cada vez.
  }
  return viewer;
}

function ask(token: string) {
  if (asked?.token !== token) {
    const known = remembered(token);
    const answer = known
      ? Promise.resolve(known)
      : fetch("/api/integrante", { cache: "no-store" })
          .then(async (res) => {
            if (!res.ok) throw new Error(String(res.status));
            const { member, photo } = (await res.json()) as Partial<Viewer>;
            return remember(token, { member: Boolean(member), photo: photo ?? null });
          })
          .catch(() => {
            asked = null;
            return NOBODY;
          });
    asked = { token, answer };
  }
  return asked.answer;
}

/** El propio perfil ya trae la foto al día: la barra de arriba la toma de ahí. */
export function setViewerPhoto(photo: string | null) {
  if (asked) {
    const { token, answer } = asked;
    asked = { token, answer: answer.then((v) => (v.photo === photo ? v : remember(token, { ...v, photo }))) };
  }
  window.dispatchEvent(new Event(PHOTO_EVENT));
}

/** Quien mira: si es integrante y su foto. Solo decide qué se muestra: el permiso se comprueba en el servidor. */
export function useViewer(): Viewer {
  const { data } = useSession();
  const token = (data as { accessToken?: string } | null)?.accessToken ?? null;
  const [known, setKnown] = useState<{ token: string; viewer: Viewer } | null>(null);

  useEffect(() => {
    if (!token) return;
    let live = true;
    const read = () => void ask(token).then((viewer) => live && setKnown({ token, viewer }));
    read();
    window.addEventListener(PHOTO_EVENT, read);
    return () => {
      live = false;
      window.removeEventListener(PHOTO_EVENT, read);
    };
  }, [token]);

  return token !== null && known?.token === token ? known.viewer : NOBODY;
}

export const useMember = () => useViewer().member;
