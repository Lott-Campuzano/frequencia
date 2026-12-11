import type { SVGProps } from "react";

/**
 * Carátula geométrica determinista para canciones sin portada propia.
 *
 * Cada combinación de título y artista produce siempre el mismo diseño y
 * paleta, funcionando igual de bien en tema claro y tema oscuro.
 */

function hash(name: string): number {
  let value = 2166136261;
  for (let i = 0; i < name.length; i += 1) {
    value ^= name.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function rng(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTES: readonly [string, string, string, string][] = [
  ["#22262e", "#d44d28", "#e8c49a", "#f4efe6"],
  ["#1f2d27", "#48996e", "#d8b467", "#eef2ec"],
  ["#2c2420", "#d96b43", "#7ea1a3", "#f6f1ea"],
  ["#252333", "#c95d4c", "#86a889", "#edeaf5"],
  ["#2d2a24", "#c78532", "#4e7c85", "#f5f1e6"],
  ["#1e2733", "#e06444", "#9db4c0", "#edf1f5"],
];

export function CoverArt({
  name,
  className = "",
  title,
}: {
  name: string;
  className?: string;
  title?: string;
} & SVGProps<SVGSVGElement>) {
  const seed = hash(name || "La Frequencia");
  const random = rng(seed);
  const variant = seed % 4;
  const [bg, accent, secondary, light] = PALETTES[seed % PALETTES.length];
  const rotate = Math.round(random() * 36) - 18;

  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={title ?? `Carátula de ${name}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      <rect width="100" height="100" fill={bg} />

      {variant === 0 ? (
        <g>
          {/* Vinilo clásico minimalista */}
          <circle cx="50" cy="50" r="40" fill="none" stroke={light} strokeWidth="0.7" opacity="0.22" />
          <circle cx="50" cy="50" r="32" fill="none" stroke={light} strokeWidth="0.7" opacity="0.28" />
          <circle cx="50" cy="50" r="24" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.9" />
          <circle cx="50" cy="50" r="14" fill={accent} />
          <circle cx="50" cy="50" r="4" fill={bg} />
          <circle cx={22 + (seed % 14)} cy={22 + (seed % 10)} r="7" fill={secondary} opacity="0.85" />
        </g>
      ) : null}

      {variant === 1 ? (
        <g transform={`rotate(${rotate} 50 50)`}>
          {Array.from({ length: 8 }, (_, index) => (
            <rect
              key={index}
              x="-20"
              y={index * 14 - 4}
              width="140"
              height={index % 2 === 0 ? 7 : 3}
              fill={index % 3 === 0 ? accent : light}
              opacity={index % 3 === 0 ? 0.9 : 0.16}
            />
          ))}
          <circle cx="66" cy="30" r="15" fill={secondary} opacity="0.92" />
        </g>
      ) : null}

      {variant === 2 ? (
        <g>
          <path d="M0 0 H64 A64 64 0 0 1 0 64 Z" fill={accent} />
          <path d="M100 100 H36 A64 64 0 0 1 100 36 Z" fill={secondary} opacity="0.88" />
          <circle cx="50" cy="50" r="13" fill={bg} />
          <circle cx="50" cy="50" r="5" fill={light} />
        </g>
      ) : null}

      {variant === 3 ? (
        <g>
          {Array.from({ length: 10 }, (_, index) => {
            const height = 18 + Math.round(random() * 58);
            return (
              <rect
                key={index}
                x={index * 9.5 + 3}
                y={100 - height}
                width="6"
                rx="2"
                height={height}
                fill={index % 3 === 0 ? accent : secondary}
                opacity={index % 3 === 0 ? 0.92 : 0.45}
              />
            );
          })}
          <circle cx="24" cy="22" r="10" fill={light} opacity="0.85" />
        </g>
      ) : null}
    </svg>
  );
}
