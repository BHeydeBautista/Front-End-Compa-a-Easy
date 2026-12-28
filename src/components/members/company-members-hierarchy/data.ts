import type { ActiveMemberInput, CategoryDefinition, DivisionKey, Rank } from "./types";

// De mayor a menor: escalafón de la planilla y, al final de cada grupo, los
// nombres anteriores.
export const rankOrder: Rank[] = [
  "Coronel",
  "Coronel (FA)",
  "Teniente Coronel",
  "Teniente Coronel (FA)",
  "Mayor",
  "Mayor (FA)",
  "Capitán",
  "Capitán (FA)",
  "Teniente Primero",
  "Teniente Primero (FA)",
  "Subteniente",
  "Subteniente (FA)",
  "Oficial Técnico Jefe 5",
  "Oficial Técnico Jefe 4",
  "Oficial Técnico Jefe 3",
  "Oficial Técnico Jefe 2",
  "Oficial Técnico 1",
  "Sargento Mayor",
  "Sargento Maestro Jefe",
  "Sargento Primero",
  "Sargento Maestro",
  "Sargento Maestro Sénior",
  "Sargento de Primera Clase",
  "Sargento Maestro (FA)",
  "Sargento de Estado Mayor",
  "Sargento Técnico",
  "Sargento",
  "Sargento de Estado Mayor (FA)",
  "Cabo Primero",
  "Cabo",
  "Especialista",
  "Aviador Sénior",
  "Soldado de Primera Clase",
  "Soldado de Primero",
  "Aviador de Primera Clase",
  "Cadete de Primero",
  "Soldado de Segunda Clase",
  "Soldado",
  "Aviador",
  "Cadete",
  "Recluta",
  "Aspirante",
  "Aviador Básico",
];

export const divisionLogo: Record<DivisionKey, string> = {
  Fenix: "/img/divisiones/fenix.png",
  Pegasus: "/img/divisiones/pegasus.png",
};

export const rankInsignia: Record<Rank, string> = {
  "Capitán": "/img/Rangos/Capitan.png",
  "Sargento Primero": "/img/Rangos/sargento-primero.png",
  "Sargento": "/img/Rangos/Sargento.png",
  "Cabo Primero": "/img/Rangos/cabo-1.png",
  "Soldado de Primero": "/img/Rangos/soldado-1.png",
  "Soldado": "/img/Rangos/Soldado.png",
  "Cadete de Primero": "/img/Rangos/Pegasus/cadete-1.png",
  "Cadete": "/img/Rangos/Pegasus/cadete.png",
  "Recluta": "/img/Rangos/Recluta.png",
  "Aspirante": "/img/Rangos/Aspirante.png",
};

export const categories: CategoryDefinition[] = [
  { title: "Altos Mandos", layout: "single", types: ["Oficial"] },
  { title: "Suboficiales", layout: "divisions", types: ["SubOficial"] },
  { title: "Enlistados", layout: "divisions", types: ["Enlistado"] },
];

export const activeMembers: ActiveMemberInput[] = [
  { name: "Winters", rank: "Capitán", type: "Oficial", division: "FENIX" },
  { name: "Caride", rank: "Sargento Primero", type: "SubOficial", division: "FENIX", reserve: true },
  { name: "Kampa", rank: "Sargento Primero", type: "SubOficial", division: "FENIX" },
  { name: "Miny", rank: "Sargento", type: "SubOficial", division: "FENIX", reserve: true },
  { name: "Crixo", rank: "Sargento", type: "SubOficial", division: "FENIX" },
  { name: "Delpino", rank: "Cabo Primero", type: "SubOficial", division: "FENIX" },
  { name: "Zureth", rank: "Cabo Primero", type: "SubOficial", division: "FENIX" },
  { name: "Ronald", rank: "Soldado de Primero", type: "Enlistado", division: "Fenix" },
  { name: "Stain", rank: "Soldado de Primero", type: "Enlistado", division: "FENIX" },
  { name: "Ricaño", rank: "Soldado de Primero", type: "Enlistado", division: "FENIX" },
  { name: "Azevirt", rank: "Cadete de Primero", type: "Enlistado", division: "Pegasus" },
  { name: "Gabo", rank: "Soldado", type: "Enlistado", division: "FENIX" },
  { name: "Martillo", rank: "Soldado de Primero", type: "Enlistado", division: "FENIX" },
  { name: "Rincon", rank: "Soldado", type: "Enlistado", division: "Fenix" },
  { name: "Nascimento", rank: "Cadete", type: "Enlistado", division: "Pegasus" },
  { name: "Kenway", rank: "Recluta", type: "Enlistado", division: "FENIX" },
  { name: "Laurie", rank: "Aspirante", type: "Enlistado", division: "Fenix" },
];
