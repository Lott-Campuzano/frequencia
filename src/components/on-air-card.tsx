"use client";

import { useRadio } from "./player-provider";

function Waveform({ playing }: { playing: boolean }) {
  return (
    <div className="flex h-8 items-end gap-1" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5, 6, 7].map((bar) => (
        <span
          key={bar}
          className="wave-bar"
          style={{
            animationDelay: `${bar * 110}ms`,
            height: `${12 + ((bar * 7) % 20)}px`,
            animationPlayState: playing ? "running" : "paused",
            opacity: playing ? 1 : 0.45,
          }}
        />
      ))}
    </div>
  );
}

export function OnAirCard() {
  const { host, block, status } = useRadio();
  const playing = status === "playing";

  return (
    <article
      id="al-aire"
      className="relative flex h-full min-h-[340px] flex-col justify-between overflow-hidden border border-line bg-surface p-5"
    >
      <div aria-hidden="true" className="grain-line absolute inset-0 opacity-50" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 -top-10 select-none font-display text-[11rem] font-bold leading-none text-paper/[0.035]"
      >
        140
      </div>

      <div className="relative flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 border border-live/50 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-live">
          <span className="live-dot" aria-hidden="true" />
          Al aire
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
          {block ? `${block.starts}—${block.ends}` : "24/7"}
        </span>
      </div>

      <div className="relative mt-8">
        <p className="label mb-2">Locutor de turno</p>
        <h1 className="display text-[clamp(3.4rem,8vw,5.6rem)] leading-[0.82] text-paper">
          {host?.name ?? "SINTONÍA"}
        </h1>
        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.22em] text-acid">
          {host ? `${block?.label}` : "Buscando señal"}
        </p>
        <p className="mt-3 max-w-[32ch] text-sm leading-relaxed text-muted">
          {host?.genre_focus ?? "La radio se está acomodando en la frecuencia."}
        </p>
        <p className="mt-4 border-l border-signal pl-3 text-xs leading-relaxed text-paper/70">
          “{host?.catchphrase ?? "Aguanta, ya casi"}”
        </p>
      </div>

      <div className="relative mt-8 flex items-end justify-between gap-4 border-t border-line pt-4">
        <div>
          <p className="label">Estudio</p>
          <p className="mt-1 text-sm">Nezahualcóyotl, MX</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            19.40° N · 98.99° O
          </p>
        </div>
        <Waveform playing={playing} />
      </div>
    </article>
  );
}
