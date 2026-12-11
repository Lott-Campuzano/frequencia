"use client";

import { useRadio } from "./player-provider";
import { CoverArt } from "./cover-art";
import { MicIcon, PlayIcon } from "./icons";

function mmss(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Lista de canciones siguientes (columna izquierda debajo del reproductor).
 * El oyente puede hacer clic en cualquier canción para ponerla de inmediato.
 */
export function UpcomingSongs() {
  const { items, index, status, playIndex } = useRadio();

  const ordered = items.length
    ? items.map((_, offset) => {
        const at = (index + offset) % items.length;
        return { item: items[at], at };
      })
    : [];

  const songCount = items.filter((item) => item.type === "song").length;

  return (
    <section aria-label="Canciones siguientes" className="panel flex flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-paper">Siguientes</h2>
          <p className="text-xs text-muted">Haz clic en una rola para ponerla ahora</p>
        </div>
        <span className="font-mono text-xs text-muted">{songCount} rolas</span>
      </div>

      <ol className="divide-y divide-line">
        {ordered.length === 0 ? (
          <li className="px-4 py-8 text-sm text-muted">Cargando canciones…</li>
        ) : (
          ordered.slice(0, 10).map(({ item, at }) => {
            const active = at === index;

            if (item.type === "voice") {
              return (
                <li
                  key={item.id}
                  className={`flex items-center gap-3 px-4 py-2 text-xs ${
                    active ? "bg-surface-2/80 text-acid" : "bg-surface-2/30 text-muted"
                  }`}
                >
                  <MicIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    Intervención de {item.hostId.toUpperCase()}
                  </span>
                </li>
              );
            }

            const { song } = item;

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => playIndex(at)}
                  className={`group flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                    active
                      ? "bg-surface-2"
                      : "hover:bg-surface-2/60"
                  }`}
                  aria-current={active ? "true" : undefined}
                >
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-line bg-surface-2">
                    {song.cover_url ? (
                      <img
                        src={song.cover_url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <CoverArt
                        name={`${song.title} ${song.artist?.name ?? ""}`}
                        className="h-full w-full"
                      />
                    )}
                    <span
                      className={`absolute inset-0 grid place-items-center bg-ink/70 text-paper transition-opacity ${
                        active && status === "playing"
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100"
                      }`}
                      aria-hidden="true"
                    >
                      <PlayIcon className="h-3.5 w-3.5 text-signal" />
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-medium ${
                        active ? "text-signal" : "text-paper"
                      }`}
                    >
                      {song.title}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {song.artist?.name ?? "Artista local"}
                      {song.artist?.city ? ` · ${song.artist.city}` : ""}
                    </p>
                  </div>

                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
                    {active && status === "playing" ? "Sonando" : mmss(song.duration_sec)}
                  </span>
                </button>
              </li>
            );
          })
        )}
      </ol>
    </section>
  );
}
