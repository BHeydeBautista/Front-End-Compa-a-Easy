"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import type { Notice } from "@/lib/notices";

type Viewer = { member: boolean; photo: string | null; notices: Notice[] };
const NOBODY: Viewer = { member: false, photo: null, notices: [] };

// Una sola consulta por cuenta aunque la pidan el menú, la portada y el pie.
let asked: { token: string; answer: Promise<Viewer> } | null = null;

// Se recuerda 10 minutos en la pestaña para no preguntar en cada página que se abre.
const STORE = "quien-mira-2";
const KEEP_MS = 10 * 60_000;
const CHANGE_EVENT = "quien-mira";

function remembered(token: string): Viewer | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "null") as (Viewer & { token: string; at: number }) | null;
    return saved?.token === token.slice(-24) && Date.now() - saved.at < KEEP_MS ? { member: saved.member, photo: saved.photo, notices: saved.notices ?? [] } : null;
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
            const { member, photo, notices } = (await res.json()) as Partial<Viewer>;
            return remember(token, { member: Boolean(member), photo: photo ?? null, notices: notices ?? [] });
          })
          .catch(() => {
            asked = null;
            return NOBODY;
          });
    asked = { token, answer };
  }
  return asked.answer;
}

/** Lo que una página acaba de traer al día (la foto, los avisos) pasa también al menú. */
export function updateViewer(patch: Partial<Pick<Viewer, "photo" | "notices">>) {
  if (asked) {
    const { token, answer } = asked;
    asked = { token, answer: answer.then((v) => (v.member ? remember(token, { ...v, ...patch }) : v)) };
  } else {
    // Todavía no se preguntó: se corrige lo guardado, que es de donde se va a leer.
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "null") as object | null;
      if (saved) sessionStorage.setItem(STORE, JSON.stringify({ ...saved, ...patch }));
    } catch {
      // Se pregunta de nuevo.
    }
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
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
    window.addEventListener(CHANGE_EVENT, read);
    return () => {
      live = false;
      window.removeEventListener(CHANGE_EVENT, read);
    };
  }, [token]);

  return token !== null && known?.token === token ? known.viewer : NOBODY;
}

export const useMember = () => useViewer().member;
