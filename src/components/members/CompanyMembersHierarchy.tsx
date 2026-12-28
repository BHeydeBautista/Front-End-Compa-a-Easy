"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { plain } from "@/components/admin/member-types";
import { Section } from "@/components/ui/Section";
import { fadeStyles } from "./company-members-hierarchy/styles";
import { isLeader } from "./company-members-hierarchy/leader";
import { buildCategoryGroups } from "./company-members-hierarchy/utils";
import type { ActiveMemberInput } from "./company-members-hierarchy/types";
import CategoryPanel from "./company-members-hierarchy/ui/CategoryPanel";
import DivisionColumn from "./company-members-hierarchy/ui/DivisionColumn";
import EnlistadosLayout from "./company-members-hierarchy/ui/EnlistadosLayout";
import { RankBlock } from "./company-members-hierarchy/ui/RankBlocks";

export default function CompanyMembersHierarchy({
  members,
}: {
  members: ActiveMemberInput[];
}) {
  const [query, setQuery] = useState("");
  const q = plain(query.trim());
  const shown = q ? members.filter((m) => plain(m.name).includes(q) || plain(m.rank).includes(q)) : members;
  // Quien lidera va siempre arriba: su grado puede ser temporal y menor que otros.
  const leaders = shown.filter((m) => isLeader(m.name));
  const categoryGroups = buildCategoryGroups(shown.filter((m) => !isLeader(m.name)));
  const leaderBlocks = buildCategoryGroups(leaders).flatMap((c) =>
    c.layout === "single" ? c.ranks : [...c.divisions.Fenix, ...c.divisions.Pegasus],
  );

  return (
    <main className="relative min-h-[calc(100vh-64px)] overflow-hidden">
      <style jsx global>
        {fadeStyles}
      </style>

      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.06)_1px,transparent_0)] bg-[size:22px_22px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/40 via-background/20 to-background/60"
        aria-hidden="true"
      />

      <Section
        id="miembros"
        align="center"
        title="Personal Activo"
        subtitle="Estructura táctica por categoría, división y rango."
      >
        <div className="relative mx-auto mb-8 max-w-md">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/50"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Buscar integrante"
            placeholder="Buscar por nombre o rango"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 w-full rounded-full border border-foreground/15 bg-background/70 pl-10 pr-4 text-sm text-foreground placeholder:text-foreground/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
          />
        </div>
        {q && !shown.length ? (
          <p role="status" className="py-8 text-center text-sm text-foreground/70">
            Nadie coincide con la búsqueda.
          </p>
        ) : null}
        <div className="grid gap-10">
          {leaderBlocks.length ? (
            <CategoryPanel title="Mando">
              {leaderBlocks.map((group) => (
                <RankBlock key={group.rank} group={group} />
              ))}
            </CategoryPanel>
          ) : null}
          {categoryGroups.map((category) => (
            <CategoryPanel key={category.title} title={category.title}>
              {category.layout === "single" ? (
                <div className="grid gap-10">
                  {category.ranks.map((group) => (
                    <RankBlock key={`${category.title}-${group.rank}`} group={group} />
                  ))}
                </div>
              ) : (
                (() => {
                  const fenixHas = category.divisions.Fenix.length > 0;
                  const pegasusHas = category.divisions.Pegasus.length > 0;

                  if (fenixHas && !pegasusHas) {
                    return <DivisionColumn division="Fenix" ranks={category.divisions.Fenix} />;
                  }

                  if (!fenixHas && pegasusHas) {
                    return <DivisionColumn division="Pegasus" ranks={category.divisions.Pegasus} />;
                  }

                  if (category.title === "Enlistados") {
                    return (
                      <EnlistadosLayout
                        fenixRanks={category.divisions.Fenix}
                        pegasusRanks={category.divisions.Pegasus}
                      />
                    );
                  }

                  return (
                    <div className="relative grid gap-10 md:grid-cols-2 md:gap-6">
                      <div
                        className="pointer-events-none absolute left-1/2 top-0 hidden h-full w-px -translate-x-1/2 bg-foreground/10 md:block"
                        aria-hidden="true"
                      />
                      <DivisionColumn division="Fenix" ranks={category.divisions.Fenix} />
                      <DivisionColumn division="Pegasus" ranks={category.divisions.Pegasus} />
                    </div>
                  );
                })()
              )}
            </CategoryPanel>
          ))}
        </div>
      </Section>
    </main>
  );
}
