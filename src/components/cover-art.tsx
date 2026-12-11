import type { SVGProps } from "react";

/**
 * Portada geométrica determinista.
 *
 * No usamos fotos ni imágenes inventadas de artistas reales. Cada nombre
 * produce siempre la misma composición, así que la portada funciona como
 * identidad visual estable en toda la app.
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

const FOREGROUNDS = ["var(--signal)", "var(--acid)", "var(--paper)", "var(--live)"];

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
  const variant = seed % 5;
  const fg = FOREGROUNDS[seed % FOREGROUNDS.length];
  const second = FOREGROUNDS[(seed + 2) % FOREGROUNDS.length];
  const rotate = Math.round(random() * 40) - 20;

  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={title ?? `Portada abstracta de ${name}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      <rect width="100" height="100" fill="var(--surface-2)" />

      {variant === 0 ? (
        <g>
          {[44, 34, 25, 16].map((radius, index) => (
            <circle
              key={radius}
              cx={48 + (seed % 7)}
              cy={52 - (seed % 5)}
              r={radius}
              fill="none"
              stroke={index % 2 === 0 ? fg : "var(--paper)"}
              strokeWidth={index === 0 ? 3 : 1.6}
              opacity={0.9 - index * 0.15}
            />
          ))}
          <circle cx={74} cy={26} r={8} fill={second} />
        </g>
      ) : null}

      {variant === 1 ? (
        <g transform={`rotate(${rotate} 50 50)`}>
          {Array.from({ length: 9 }, (_, index) => (
            <rect
              key={index}
              x="-25"
              y={index * 13 - 8}
              width="150"
              height={index % 3 === 0 ? 7 : 3}
              fill={index % 3 === 0 ? fg : "var(--paper)"}
              opacity={index % 3 === 0 ? 0.92 : 0.22}
            />
          ))}
          <rect x="58" y="10" width="30" height="30" fill={second} opacity="0.9" />
        </g>
      ) : null}

      {variant === 2 ? (
        <g>
          <path d="M0 0 H62 A62 62 0 0 1 0 62 Z" fill={fg} />
          <path d="M100 100 H38 A62 62 0 0 1 100 38 Z" fill={second} opacity="0.9" />
          <circle cx="50" cy="50" r="12" fill="var(--ink)" />
          <circle cx="50" cy="50" r="5" fill="var(--paper)" />
        </g>
      ) : null}

      {variant === 3 ? (
        <g>
          {Array.from({ length: 12 }, (_, index) => {
            const height = 14 + Math.round(random() * 64);
            return (
              <rect
                key={index}
                x={index * 8.5 + 1.5}
                y={100 - height}
                width="5"
                height={height}
                fill={index % 4 === 0 ? fg : "var(--paper)"}
                opacity={index % 4 === 0 ? 0.95 : 0.34}
              />
            );
          })}
          <rect x="16" y="12" width="26" height="12" fill={second} />
        </g>
      ) : null}

      {variant === 4 ? (
        <g>
          <g fill="none" stroke="var(--paper)" strokeWidth="0.8" opacity="0.4">
            {[20, 40, 60, 80].map((value) => (
              <g key={value}>
                <line x1={value} y1="0" x2={value} y2="100" />
                <line x1="0" y1={value} x2="100" y2={value} />
              </g>
            ))}
          </g>
          <circle cx={30 + (seed % 14)} cy={34 + (seed % 10)} r="15" fill={fg} />
          <circle cx={68} cy={66} r="24" fill="none" stroke={second} strokeWidth="4" />
          <rect x="58" y="18" width="18" height="18" fill="var(--acid)" opacity="0.85" />
        </g>
      ) : null}

      <rect x="0.5" y="0.5" width="99" height="99" fill="none" stroke="var(--line-strong)" strokeWidth="1" />
    </svg>
  );
}
