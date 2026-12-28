"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/compania", label: "Organización" },
  { href: "/compania/rangos", label: "Rangos y deberes" },
  { href: "/compania/cursos", label: "Cursos y especialidades" },
  { href: "/compania/equipamiento", label: "Equipamiento y radio" },
];

export function CompanyNav() {
  const path = usePathname();
  return (
    <nav aria-label="Secciones de la Compañía" className="border-b border-foreground/10">
      <ul className="mx-auto flex max-w-6xl gap-x-6 overflow-x-auto px-4 sm:px-6">
        {TABS.map((t) => (
          <li key={t.href} className="shrink-0">
            <Link
              href={t.href}
              aria-current={path === t.href ? "page" : undefined}
              className={cn(
                "inline-flex h-12 items-center border-b-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40",
                path === t.href ? "border-leader text-foreground" : "border-transparent text-foreground/70 hover:text-foreground",
              )}
            >
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
