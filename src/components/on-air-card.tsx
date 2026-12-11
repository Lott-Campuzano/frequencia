"use client";

import { useRadio } from "./player-provider";

function Waveform({ playing }: { playing: boolean }) {
  return (
    <div className="flex h-9 items-end gap-[3px]" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((bar) => (
        <span
          key={bar}
          className="wave-bar"
          style={{
            animationDelay: `${bar * 90}ms`,
            height: `${8 + ((bar * 7) % 24)}px`,
            animationPlayState: playing ? "running" : "paused",
            opacity: playing ? 1 : 0.35,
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
      <div aria-hidden="true" className="grain-line absolute inset-0 opacity-40" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -top-8 select-none font-display text-[9rem] font-extrabold leading-none text-paper/[0.035]"
      >
        140
      </div>

      <div className="relative flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 border border-live/50 px-2 py-1 font-mono text-[10px] uppercase leading-none tracking-[0.16em] text-live">
          <span className="live-dot" aria-hidden="true" />
          Al aire
        </span>
        <span className="meta">{block ? `${block.starts}—${block.ends}` : "24/7"}</span>
      </div>

      <div className="relative mt-6">
        <p className="meta text-acid">{block?.label ?? "Turno automatizado"}</p>
        <h1 className="display mt-2 text-[clamp(3.6rem,8vw,6rem)] leading-[0.8] text-paper">
          {host?.name ?? "SINTONÍA"}
        </h1>
        <p className="mt-3 max-w-[30ch] text-sm leading-relaxed text-muted">
          {host?.genre_focus ?? "La radio se está acomodando en la frecuencia."}
        </p>
        <blockquote className="mt-5 border-l-2 border-signal pl-3 text-pretty text-sm leading-relaxed text-paper/80">
          “{host?.catchphrase ?? "Aguanta, ya casi"}”
        </blockquote>
      </div>

      <div className="relative mt-6 flex items-end justify-between gap-4 border-t border-line pt-4">
        <div>
          <p className="meta">Estudio</p>
          <p className="mt-1.5 text-sm">San José Tenería, Edomex</p>
          <p className="meta mt-1.5">18.96° N · 99.59° O</p>
        </div>
        <Waveform playing={playing} />
      </div>
    </article>
  );
}
