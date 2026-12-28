import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { CompanyMember } from "@/lib/company";
import { resolveRankImage } from "@/lib/rank-images";

export function Unavailable() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <p className="text-base text-foreground/80">
        Estos datos salen de la planilla de la Compañía y todavía no llegaron. Probá de nuevo en unos minutos.
      </p>
    </div>
  );
}

export function Block({ id, title, intro, children }: { id?: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28">
      <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
      {intro ? <p className="mt-2 max-w-2xl text-sm leading-6 text-foreground/70">{intro}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function Page({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{title}</h1>
      <p className="mt-3 max-w-2xl text-pretty text-base leading-7 text-foreground/70">{intro}</p>
      <div className="mt-10 space-y-14">{children}</div>
    </div>
  );
}

export function ReserveTag() {
  return <span className="shrink-0 rounded-full border border-reserve/50 px-2 py-0.5 text-xs font-semibold text-reserve">Reserva</span>;
}

export function MemberLink({ member, detail }: { member: CompanyMember; detail?: string | null }) {
  return (
    <Link
      href={`/usuario/${member.id}`}
      className="flex min-h-14 items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
    >
      <Image
        src={resolveRankImage(member.rango, member.division)}
        alt=""
        width={36}
        height={36}
        className="h-9 w-9 shrink-0 object-contain"
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-semibold text-foreground">{member.nombre}</span>
        <span className="block text-sm text-foreground/70">{[detail, member.rango].filter(Boolean).join(" · ")}</span>
      </span>
      {member.reserva ? <ReserveTag /> : null}
    </Link>
  );
}

export function NameLinks({ members }: { members: CompanyMember[] }) {
  return (
    <>
      {members.map((m, i) => (
        <span key={m.id}>
          {i ? ", " : ""}
          <Link href={`/usuario/${m.id}`} className="underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
            {m.nombre}
          </Link>
        </span>
      ))}
    </>
  );
}
