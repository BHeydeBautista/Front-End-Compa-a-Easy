"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

// Una sola consulta por cuenta aunque la pidan el menú, la portada y el pie.
let asked: { token: string; answer: Promise<boolean> } | null = null;

function ask(token: string) {
  if (asked?.token !== token) {
    const answer = fetch("/api/integrante", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return Boolean(((await res.json()) as { member?: boolean }).member);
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
