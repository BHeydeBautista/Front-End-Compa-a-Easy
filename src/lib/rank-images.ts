// Insignias reales de Estados Unidos por grado: Ejército (Fénix) y Fuerza Aérea
// (Pegasus). Los oficiales llevan la misma en las dos. En la realidad E-1 no
// lleva insignia: se muestra el emblema de la Compañía para los aspirantes.
const ARMY = "/img/Rangos/ejercito";
const AIR = "/img/Rangos/fuerza-aerea";
const OFFICER = "/img/Rangos/oficiales";
const NO_RANK = "/brand/logo2.png";

const FENIX: Record<string, string> = {
  ASPIRANTE: `${ARMY}/E-1.png`,
  RECLUTA: `${ARMY}/E-1.png`,
  SOLDADO: `${ARMY}/E-2.svg`,
  SOLDADODESEGUNDACLASE: `${ARMY}/E-2.svg`,
  SOLDADODEPRIMERA: `${ARMY}/E-3.svg`,
  SOLDADODEPRIMERACLASE: `${ARMY}/E-3.svg`,
  ESPECIALISTA: `${ARMY}/E-4.png`,
  CABO: `${ARMY}/E-4-cabo.svg`,
  SARGENTO: `${ARMY}/E-5.svg`,
  SARGENTODEESTADOMAYOR: `${ARMY}/E-6.svg`,
  SARGENTODEPRIMERACLASE: `${ARMY}/E-7.svg`,
  SARGENTOMAESTRO: `${ARMY}/E-8.svg`,
  SARGENTOPRIMERO: `${ARMY}/E-8-primero.svg`,
  SARGENTOMAYOR: `${ARMY}/E-9.svg`,
  SARGENTOMAYORDECOMANDO: `${ARMY}/E-9-comando.svg`,
  SARGENTOMAYORDELEJERCITO: `${ARMY}/E-9-ejercito.svg`,
  OFICIALTECNICO1: `${OFFICER}/W-1.svg`,
  OFICIALTECNICOJEFE2: `${OFFICER}/W-2.svg`,
  OFICIALTECNICOJEFE3: `${OFFICER}/W-3.svg`,
  OFICIALTECNICOJEFE4: `${OFFICER}/W-4.svg`,
  OFICIALTECNICOJEFE5: `${OFFICER}/W-5.svg`,
};

const PEGASUS: Record<string, string> = {
  AVIADORBASICO: `${ARMY}/E-1.png`,
  AVIADOR: `${AIR}/E-2.png`,
  AVIADORDEPRIMERACLASE: `${AIR}/E-3.png`,
  AVIADORSENIOR: `${AIR}/E-4.png`,
  SARGENTODEESTADOMAYOR: `${AIR}/E-5.png`,
  SARGENTOTECNICO: `${AIR}/E-6.png`,
  SARGENTOMAESTRO: `${AIR}/E-7.png`,
  SARGENTOMAESTROSENIOR: `${AIR}/E-8.png`,
  SARGENTOMAESTROJEFE: `${AIR}/E-9.png`,
  SARGENTOMAESTROJEFEDECOMANDO: `${AIR}/E-9-comando.png`,
  SARGENTOMAESTROJEFEDELAFUERZAAEREA: `${AIR}/E-9-fuerza-aerea.png`,
};

const OFFICERS: Record<string, string> = {
  SUBTENIENTE: `${OFFICER}/O-1.png`,
  TENIENTESEGUNDO: `${OFFICER}/O-1.png`,
  TENIENTEPRIMERO: `${OFFICER}/O-2.png`,
  CAPITAN: `${OFFICER}/O-3.png`,
  MAYOR: `${OFFICER}/O-4.png`,
  TENIENTECORONEL: `${OFFICER}/O-5.png`,
  CORONEL: `${OFFICER}/O-6.png`,
  GENERALDEBRIGADA: `${OFFICER}/O-7.svg`,
  GENERALDEDIVISION: `${OFFICER}/O-8.svg`,
  TENIENTEGENERAL: `${OFFICER}/O-9.svg`,
  GENERAL: `${OFFICER}/O-10.svg`,
  GENERALDELEJERCITO: `${OFFICER}/O-11.svg`,
  GENERALDELAFUERZAAEREA: `${OFFICER}/O-11.svg`,
};

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/gi, "")
    .toUpperCase();

/** Insignia del rango, o null si no es un grado conocido. */
export function findRankImage(rankName: string | null | undefined, division?: string | null): string | null {
  const raw = String(rankName ?? "");
  // "(FA)" distingue en la planilla los grados de Fuerza Aérea que se llaman igual.
  const air = /\(FA\)/i.test(raw) || normalize(division ?? "") === "PEGASUS";
  const name = normalize(raw.replace(/\(FA\)/i, ""));
  return (air ? (PEGASUS[name] ?? FENIX[name]) : (FENIX[name] ?? PEGASUS[name])) ?? OFFICERS[name] ?? null;
}

export function resolveRankImage(rankName: string | null | undefined, division?: string | null): string {
  return findRankImage(rankName, division) ?? NO_RANK;
}
