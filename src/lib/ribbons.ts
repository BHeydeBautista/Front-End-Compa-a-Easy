import type { Emblem } from "./campaigns";

// Cintas del pasador. Cada una se escribe del borde al centro ("color ancho") y se
// espeja, como las de verdad. Los colores van por especialidad.
const C = {
  verde: "#3f5a2e", oliva: "#6b6b34", arena: "#cdb98a", negro: "#16181a", blanco: "#ececea", gris: "#7f868c",
  oro: "#d9a92e", rojo: "#a3202a", bordo: "#5f1522", azul: "#1f3c74", celeste: "#6ea6d0", marino: "#132441",
  naranja: "#c7601f", violeta: "#553475", turquesa: "#1f7a78", marron: "#5b3d24",
};
type Color = keyof typeof C;

const COURSES: Record<string, string> = {
  // Ascenso
  "C.B.I": "verde 5, arena 2",
  "C.A.I": "verde 3, oro 1, verde 2, arena 2",
  "C.O.S": "marron 2, verde 3, naranja 2",
  "C.L": "azul 5, blanco 2",
  "C.L.T": "azul 3, blanco 1, azul 2, oro 1",
  "C.L.E": "azul 2, oro 1, azul 2, blanco 2",
  "C.L.E.II": "azul 1, oro 1, azul 1, oro 1, azul 1, blanco 2",
  "C.L.C": "azul 2, blanco 1, rojo 2, blanco 1, oro 1",
  // Infantería
  "C.R.A": "verde 2, blanco 1, verde 4",
  "C.A.C": "verde 2, negro 2, oro 1, rojo 1",
  "C.A.P": "negro 3, oro 1, rojo 2",
  "C.G.C": "oliva 3, rojo 1, oliva 1, oro 1",
  "C.A.T": "negro 2, naranja 2, verde 2",
  "C.A.T.P": "naranja 1, negro 3, naranja 1, blanco 1",
  "C.M.O": "marron 3, oro 1, negro 2",
  "C.O.U": "gris 3, negro 1, gris 2, blanco 1",
  // Tiradores y observación
  "C.T.D": "arena 3, negro 1, arena 2, rojo 1",
  "C.T.S": "arena 2, negro 1, arena 1, negro 1, rojo 1",
  "C.F.T": "negro 4, arena 1, rojo 1",
  "C.O.B": "violeta 4, arena 2",
  "C.O.A": "violeta 2, arena 1, violeta 2, verde 2",
  "C.E.R": "oliva 2, celeste 1, oliva 2, negro 1",
  // Apoyo
  "C.R.L": "turquesa 3, oro 1, turquesa 2, blanco 1",
  "C.M.C": "bordo 3, blanco 2, bordo 1, blanco 1",
  "C.P.I": "blanco 3, verde 1, blanco 1, verde 1",
  "C.I.C": "rojo 3, blanco 1, marron 2",
  "C.E.E": "rojo 1, negro 1, oro 1, negro 1, rojo 2",
  "C.C.E": "marron 2, arena 1, marron 3",
  "C.V.C": "oro 2, oliva 2, negro 2",
  "C.V.P": "oro 1, oliva 1, oro 1, negro 3",
  // Aire
  "C.P.C": "celeste 3, blanco 1, celeste 1, bordo 2",
  "C.A.E": "celeste 2, verde 2, blanco 1, verde 1",
  "C.A.R": "celeste 2, marino 2, oro 1",
  "C.A.F": "marino 3, celeste 1, blanco 1, celeste 1",
  "C.A.A": "marino 2, rojo 1, celeste 3",
  "C.P.D": "celeste 1, gris 3, celeste 1, negro 1",
  // Fuerzas especiales
  "C.F.E.E": "negro 3, oro 1, negro 1, oro 1",
  "C.F.E.C": "negro 2, rojo 1, negro 2, rojo 1",
  "C.R.R": "negro 1, blanco 1, marino 3, oro 1",
  "C.O.E": "negro 2, violeta 1, negro 3",
  "C.O.H": "negro 1, turquesa 2, negro 1, oro 1",
  "C.O.M": "marino 2, blanco 1, turquesa 1, blanco 1, marino 1",
  "C.O.P": "rojo 2, oro 1, rojo 3",
  "C.C.O": "gris 1, negro 2, gris 1, rojo 1",
};

const CAMPAIGNS: Record<Emblem, string> = {
  spartan: "bordo 3, oro 2, bordo 1, oro 1",
  kraken: "turquesa 3, blanco 1, turquesa 1, negro 1",
  estrella: "oliva 3, arena 1, oliva 1, oro 1",
};

const PATTERNS = Object.values(C).length;

/** Curso nuevo que todavía no tiene cinta: siempre la misma para el mismo código. */
function invented(code: string) {
  let h = 7;
  for (const ch of code) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const names = Object.keys(C) as Color[];
  const a = h % PATTERNS;
  const b = (a + 1 + (Math.floor(h / 17) % (PATTERNS - 1))) % PATTERNS;
  return `${names[a]} 2, ${names[b]} 1, ${names[a]} 2, ${names[b]} 1`;
}

export type Band = { color: string; x: number; width: number };

/** Franjas de lado a lado en un ancho de 100. */
function bands(pattern: string): Band[] {
  const half = pattern.split(",").map((part) => {
    const [name, width] = part.trim().split(" ");
    return { color: C[name as Color], width: Number(width) };
  });
  const all = [...half, ...[...half].reverse()];
  const unit = 100 / all.reduce((sum, b) => sum + b.width, 0);
  return all.map((b, i) => ({
    color: b.color,
    width: b.width * unit,
    x: all.slice(0, i).reduce((sum, p) => sum + p.width, 0) * unit,
  }));
}

export const courseRibbon = (code: string) => bands(COURSES[code.trim().toUpperCase()] ?? invented(code));
export const campaignRibbon = (emblem: Emblem) => bands(CAMPAIGNS[emblem] ?? CAMPAIGNS.estrella);
