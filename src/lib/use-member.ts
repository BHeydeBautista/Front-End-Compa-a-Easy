"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

// Una sola consulta por cuenta aunque la pidan el menú, la portada y el pie.
let asked: { token: string; answer: Promise<boolean> } | null = null;

// Se recuerda 10 minutos en la pestaña para no preguntar en cada página que se abre.
const STORE = "integrante";
const KEEP_MS = 10 * 60_000;

function remembered(token: string): boolean | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "null") as { token: string; member: boolean; at: number } | null;
    return saved?.token === token.slice(-24) && Date.now() - saved.at < KEEP_MS ? saved.member : null;
  } catch {
    return null;
  }
}

function remember(token: string, member: boolean) {
  try {
    sessionStorage.setItem(STORE, JSON.stringify({ token: token.slice(-24), member, at: Date.now() }));
  } catch {
    // Sin almacenamiento se pregunta cada vez.
  }
  return member;
}

function ask(token: string) {
  if (asked?.token !== token) {
    const known = remembered(token);
    const answer = known !== null ? Promise.resolve(known) : fetch("/api/integrante", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return remember(token, Boolean(((await res.json()) as { member?: boolean }).member));
      })
      .catch(() => {
        asked = null;
        return false;
      });
    asked = { token, answer };
  }
  return asked.answer;
}

/** Si quien mira es integrante (con rango). Solo decide qué se muestra: el permiso se comprueba en el servidor. */
export function useMember() {
  const { data } = useSession();
  const token = (data as { accessToken?: string } | null)?.accessToken ?? null;
  const [memberToken, setMemberToken] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let live = true;
    ask(token).then((yes) => live && setMemberToken(yes ? token : null));
    return () => {
      live = false;
    };
  }, [token]);

  return token !== null && memberToken === token;
}
