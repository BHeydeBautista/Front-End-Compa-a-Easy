import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { CompanyMember } from "../types";
import ReserveBadge from "./ReserveBadge";

export default function MemberCard({ member }: { member: CompanyMember }) {
  const isLeader = member.name.trim().toLowerCase() === "winters";
  const hasProfile = typeof member.id === "number" && member.id > 0;

  const className =
    "flex min-h-14 items-center gap-3 rounded-xl border bg-background/40 px-4 py-2 " +
    (isLeader ? "border-leader/60 bg-leader/10" : "border-foreground/15");

  const content = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-semibold text-foreground">{member.name}</span>
        {isLeader ? <span className="block text-xs text-leader">Líder de la Compañía</span> : null}
      </span>
      {member.reserve ? <ReserveBadge /> : null}
      {hasProfile ? <ChevronRight className="h-4 w-4 shrink-0 text-foreground/50" aria-hidden="true" /> : null}
    </>
  );

  if (!hasProfile) return <div className={className}>{content}</div>;
  return (
    <Link
      href={`/usuario/${member.id}`}
      className={
        className +
        " transition-colors hover:border-foreground/40 hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
      }
    >
      {content}
    </Link>
  );
}
