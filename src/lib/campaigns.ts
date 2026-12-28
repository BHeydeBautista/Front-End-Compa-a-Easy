// Datos de campañas que da el backend (GET /campaigns, solo integrantes).
export type Emblem = "spartan" | "kraken" | "estrella";

export type Campaign = {
  id: number;
  name: string;
  map: string | null;
  description: string | null;
  mission: string | null;
  emblem: Emblem;
  startsOn: string | null;
  endsOn: string | null;
  suspended: boolean;
  misiones: number;
  minutos: number;
  medallas: number[];
};

export type ServerLive = {
  online: boolean;
  mission: string | null;
  map: string | null;
  players: number;
  slots: number;
  /** Null si la notebook todavía no lo informa. */
  teamspeak: boolean | null;
  talking: number | null;
  at: string;
};

export type CampaignsOverview = { servidor: ServerLive | null; ultimaSenal?: string | null; campanas: Campaign[] };

export type CampaignState = "curso" | "suspendida" | "terminada";
export const campaignState = (c: Campaign): CampaignState => (c.endsOn ? "terminada" : c.suspended ? "suspendida" : "curso");
export const STATE_LABEL: Record<CampaignState, string> = { curso: "En curso", suspendida: "Suspendida", terminada: "Terminada" };

const MAPS: Record<string, string> = {
  takistan: "Takistán",
  altis: "Altis",
  stratis: "Stratis",
  malden: "Malden",
  zargabad: "Zargabad",
  chernarus: "Chernarus",
  chernarus_summer: "Chernarus (verano)",
  sara: "Sahrani",
  utes: "Utes",
};

export const mapName = (value: string) => MAPS[value.toLowerCase()] ?? value;

const sameText = (a: string | null, b: string | null) => Boolean(a && b) && a!.toLowerCase() === b!.toLowerCase();

/** La campaña que corresponde a la misión cargada en el servidor. */
export const campaignOf = (campaigns: Campaign[], mission: string | null) =>
  campaigns.find((c) => campaignState(c) === "curso" && sameText(c.mission, mission));

const monthYear = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("es-AR", { month: "long", year: "numeric", timeZone: "UTC" });

export function campaignDates({ startsOn, endsOn }: Pick<Campaign, "startsOn" | "endsOn">) {
  const from = startsOn && monthYear(startsOn);
  const to = endsOn && monthYear(endsOn);
  if (from && to) return from === to ? from : `${from} a ${to}`;
  if (to) return `Terminó en ${to}`;
  return from ? `Desde ${from}` : null;
}
