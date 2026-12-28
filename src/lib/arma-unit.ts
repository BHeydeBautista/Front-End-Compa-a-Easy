/** La unidad oficial en Arma 3 Units. */
export const ARMA_UNIT_URL = "https://units.arma3.com/unit/compeasy";

/** Lo que contesta GET /arma-unit/me. "sin-datos": Arma Units no respondió. */
export type ArmaUnitStatus =
  | { estado: "dentro"; usuario: string; elegido: boolean }
  | { estado: "falta"; libres: { id: string; username: string }[] }
  | { estado: "sin-datos" };
