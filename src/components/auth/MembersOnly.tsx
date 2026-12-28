import Link from "next/link";
import { Section } from "@/components/ui/Section";
import type { MemberAccess } from "@/lib/member-access";

const REASON: Record<Exclude<MemberAccess, "member">, string> = {
  guest: "Iniciá sesión con tu cuenta para verlo.",
  outsider: "Tu cuenta todavía no tiene rango. Vas a poder verlo cuando entres como Aspirante.",
  unknown: "No pudimos comprobar tu cuenta. Probá de nuevo en un minuto.",
};

/** Lo que ve quien no es integrante en una página privada. */
export function MembersOnly({ title, access }: { title: string; access: Exclude<MemberAccess, "member"> }) {
  return (
    <Section title={title} subtitle="Es solo para integrantes de la Compañía.">
      <p className="text-base text-foreground/85">{REASON[access]}</p>
      {access === "guest" ? (
        <Link
          href="/unete"
          className="mt-6 inline-flex h-11 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50"
        >
          Iniciar sesión
        </Link>
      ) : null}
    </Section>
  );
}
