import { useId } from "react";
import type { Emblem } from "@/lib/campaigns";

const RIBBON: Record<Emblem, [string, string]> = {
  spartan: ["#7f1d1d", "#d4af37"],
  kraken: ["#134e4a", "#cbd5e1"],
  estrella: ["#3f4a2a", "#d6c79a"],
};

function Figure({ emblem }: { emblem: Emblem }) {
  if (emblem === "spartan") {
    return (
      <>
        {/* Penacho y casco corintio de frente */}
        <path d="M19 53c0-13 5.500-20 13-20s13 7 13 20l-3.600-1.400C40.600 43.500 37.200 39 32 39s-8.600 4.500-9.400 12.600z" fill="#7f1d1d" />
        <path
          fillRule="evenodd"
          d="M32 41c6.600 0 10 5 10 12v8.500c0 4.200-2.300 7.700-6.300 10.300l-1.500-10.300v-3.800h4.600c.4-2.700-1.500-4.200-4.600-4.200h-4.400c-3.100 0-5 1.500-4.600 4.200h4.600v3.800l-1.500 10.300C24.300 69.200 22 65.700 22 61.500V53c0-7 3.400-12 10-12z"
          fill="#3b2a08"
        />
      </>
    );
  }
  if (emblem === "kraken") {
    return (
      <g fill="none" stroke="#3b2a08" strokeWidth="2.400" strokeLinecap="round">
        <path d="M32 40c-5.500 0-8.500 4-8.500 8.500 0 3.500 1.800 5.500 3 7.500h11c1.200-2 3-4 3-7.500C40.500 44 37.500 40 32 40z" fill="#3b2a08" stroke="none" />
        <path d="M27 55c-.5 5-3.500 7-7 6.500-2-.3-2.500-2.800-.7-3.400" />
        <path d="M37 55c.5 5 3.500 7 7 6.500 2-.3 2.500-2.800.7-3.400" />
        <path d="M30 56c.3 6-1.500 10-5 11.500-1.900.8-3.300-1.200-1.900-2.500" />
        <path d="M34 56c-.3 6 1.500 10 5 11.500 1.900.8 3.300-1.200 1.900-2.500" />
        <path d="M32 56v14" />
        <circle cx="29" cy="50" r="1.300" fill="#e8c65a" stroke="none" />
        <circle cx="35" cy="50" r="1.300" fill="#e8c65a" stroke="none" />
      </g>
    );
  }
  return <path d="M32 40l3.900 10.300 11 .5-8.600 6.900 2.900 10.600L32 62.200l-9.200 6.100 2.900-10.600-8.600-6.900 11-.5z" fill="#3b2a08" />;
}

/** Medalla de campaña. `earned` en falso la muestra apagada. */
export function Medal({ emblem, earned = true, className }: { emblem: Emblem; earned?: boolean; className?: string }) {
  const id = `medalla${useId().replace(/\W/g, "")}`;
  const [ribbon, stripe] = RIBBON[emblem] ?? RIBBON.estrella;
  return (
    <svg viewBox="0 0 64 82" className={className} aria-hidden="true" style={earned ? undefined : { filter: "grayscale(1)", opacity: 0.35 }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e3a1" />
          <stop offset="0.5" stopColor="#d4a93a" />
          <stop offset="1" stopColor="#8a6414" />
        </linearGradient>
      </defs>
      <path d="M16 0h32v22L32 32 16 22z" fill={ribbon} />
      <path d="M22 0h4v28.300l-4-2.500zM38 0h4v25.800l-4 2.500z" fill={stripe} />
      <circle cx="32" cy="55" r="25" fill={`url(#${id})`} />
      <circle cx="32" cy="55" r="21.500" fill="#e3bd55" stroke="#7a5710" strokeWidth="1" />
      <Figure emblem={emblem} />
    </svg>
  );
}
