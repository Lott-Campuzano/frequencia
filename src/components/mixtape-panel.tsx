"use client";

import { useRadio } from "./player-provider";
import type { HostTape } from "./host-picker";

function mmss(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * El mixtape del turno sigue al locutor que está al aire. Si el oyente cambia
 * de cabina, esta lista cambia con el motor y no se queda con el turno inicial.
 */
export function MixtapePanel({ entries }: { entries: HostTape[] }) {
  const { host } = useRadio();
  const active = entries.find((entry) => entry.host.id === host?.id) ?? entries[0];
  if (!active) return null;

  const { host: current, songs } = active;

  return (
    <section className="border border-line bg-surface" aria-label="Mixtape del turno">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.18em]">
          Mixtape de {current.name}
        </h2>
        <span className="meta">{current.block_hours}</span>
      </div>

      <ol>
        {songs.map((song, index) => (
          <li
            key={song.id}
            className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0"
          >
            <span className="w-5 font-mono text-[10px] tabular-nums text-muted">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-paper">{song.title}</p>
              <p className="truncate text-xs text-muted">
                {song.artist?.name ?? "Artista local"} · {song.genre}
              </p>
            </div>
            <span className="meta tabular-nums">{mmss(song.duration_sec)}</span>
          </li>
        ))}
        {!songs.length ? (
          <li className="px-4 py-6 text-sm text-muted">
            Este locutor todavía no tiene rolas cargadas.
          </li>
        ) : null}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
        <p className="meta">{current.genre_focus}</p>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-acid">
          “{current.catchphrase}”
        </p>
      </div>
    </section>
  );
}
