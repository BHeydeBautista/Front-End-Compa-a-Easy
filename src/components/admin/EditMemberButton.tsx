"use client";

import { Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { MemberEditor } from "./MemberEditor";
import { teamNames, type AdminCourse, type AdminMember, type AdminRank } from "./member-types";

type Loaded = { member: AdminMember; teams: string[]; ranks: AdminRank[]; courses: AdminCourse[] };

/** Abre la ficha de edición desde el perfil. Solo para administradores. */
export function EditMemberButton({
  userId,
  isSelf,
  backendBaseUrl,
  accessToken,
}: {
  userId: number;
  isSelf: boolean;
  backendBaseUrl: string;
  accessToken: string;
}) {
  const router = useRouter();
  const [data, setData] = useState<Loaded | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = async () => {
    setBusy(true);
    setError(null);
    try {
      const get = <T,>(path: string) => apiRequest<T>(`${backendBaseUrl}${path}`, accessToken);
      const [members, ranks, courses] = await Promise.all([
        get<AdminMember[]>("/users?includeDeleted=true"),
        get<AdminRank[]>("/ranks"),
        get<AdminCourse[]>("/courses"),
      ]);
      const member = members.find((m) => m.id === userId);
      if (!member) throw new Error("No encontramos a este integrante.");
      setData({ member, teams: teamNames(members), ranks, courses });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={open}
        disabled={busy}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-60"
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
        {busy ? "Abriendo…" : "Editar rango, cursos y equipo"}
      </button>
      {error ? <p role="alert" className="mt-2 text-sm font-semibold text-reserve">{error}</p> : null}
      {data ? (
        <MemberEditor
          {...data}
          isSelf={isSelf}
          backendBaseUrl={backendBaseUrl}
          accessToken={accessToken}
          onSaved={() => router.refresh()}
          onClose={() => setData(null)}
        />
      ) : null}
    </div>
  );
}
